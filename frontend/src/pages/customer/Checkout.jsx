
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import {
  createOrderApi,
  fetchCurrentUser,
  createRazorpayOrderApi,
  verifyRazorpayPaymentApi,
} from '../../services/api';

const RAZORPAY_SCRIPT_URL =
  'https://checkout.razorpay.com/v1/checkout.js';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );

    if (existingScript) {
      existingScript.addEventListener(
        'load',
        () => resolve(Boolean(window.Razorpay)),
        { once: true }
      );
      existingScript.addEventListener(
        'error',
        () => resolve(false),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

function Checkout() {
  const {
    items,
    total,
    loading,
    refreshCart,
    clearCartState,
    showNotification,
  } = useCart();

  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [shippingInfo, setShippingInfo] = useState({
    shippingName: '',
    shippingPhone: '',
    shippingAddress: '',
    paymentMethod: 'Cash on Delivery',
  });

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  useEffect(() => {
    async function loadUser() {
      try {
        const user = await fetchCurrentUser();

        if (user) {
          setShippingInfo((previous) => ({
            ...previous,
            shippingName: user.name || previous.shippingName,
            shippingPhone: user.phone || previous.shippingPhone,
            shippingAddress: user.address || previous.shippingAddress,
          }));
        }
      } catch (err) {
        console.warn(
          'Could not load customer details:',
          err.message
        );
      }
    }

    loadUser();
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;

    setShippingInfo((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!items.length) {
      setError('Your cart is empty.');
      return;
    }

    if (
      !shippingInfo.shippingName.trim() ||
      !shippingInfo.shippingPhone.trim() ||
      !shippingInfo.shippingAddress.trim()
    ) {
      setError('Please complete all delivery details.');
      return;
    }

    setSubmitting(true);

    try {
      // Cash on Delivery: retain the existing order flow.
      if (shippingInfo.paymentMethod === 'Cash on Delivery') {
        const result = await createOrderApi(shippingInfo);

        if (!result?.success) {
          throw new Error(
            result?.error || 'Could not place your order.'
          );
        }

        clearCartState();
        await refreshCart();

        showNotification(
          `Order ${
            result.order?.id ? `#${result.order.id} ` : ''
          }placed successfully!`,
          'success'
        );

        navigate('/shop/account/orders');
        return;
      }

      // Load Razorpay Checkout before creating the online order.
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          'Could not load Razorpay Checkout. Check your internet connection and try again.'
        );
      }

      // Create the GoGreen order. The backend must preserve the
      // cart for Razorpay orders until payment is verified.
      const orderResult = await createOrderApi({
        ...shippingInfo,
        paymentMethod: 'Razorpay',
      });

      if (!orderResult?.success || !orderResult.order?.id) {
        throw new Error(
          orderResult?.error ||
            'Could not create your GoGreen order.'
        );
      }

      const gogreenOrderId = orderResult.order.id;

      // Create a Razorpay gateway order for this GoGreen order.
      const gatewayOrder =
        await createRazorpayOrderApi(gogreenOrderId);

      if (
        !gatewayOrder?.success ||
        !gatewayOrder.keyId ||
        !gatewayOrder.orderId
      ) {
        throw new Error(
          gatewayOrder?.error ||
            'Could not create the Razorpay payment order.'
        );
      }

      // Open Razorpay Checkout and verify its response on the backend.
      await new Promise((resolve, reject) => {
        let paymentHandlerCalled = false;

        const checkout = new window.Razorpay({
          key: gatewayOrder.keyId,
          amount: gatewayOrder.amount,
          currency: gatewayOrder.currency || 'INR',
          name: 'GoGreen',
          description: `Order #${gogreenOrderId}`,
          order_id: gatewayOrder.orderId,

          prefill: {
            name: shippingInfo.shippingName,
            contact: shippingInfo.shippingPhone,
          },

          notes: {
            gogreen_order_id: String(gogreenOrderId),
          },

          theme: {
            color: '#198754',
          },

          handler: async (response) => {
            paymentHandlerCalled = true;

            try {
              const verification =
                await verifyRazorpayPaymentApi({
                  order_id: gogreenOrderId,
                  razorpay_order_id:
                    response.razorpay_order_id,
                  razorpay_payment_id:
                    response.razorpay_payment_id,
                  razorpay_signature:
                    response.razorpay_signature,
                });

              if (!verification?.success) {
                throw new Error(
                  verification?.error ||
                    'Payment verification was not successful.'
                );
              }

              // Clear local cart state and refresh from the backend.
              clearCartState();
              await refreshCart();

              showNotification(
                `Payment successful! Order #${gogreenOrderId}`,
                'success'
              );

              navigate('/shop/account/orders');
              resolve();
            } catch (verificationError) {
              reject(
                new Error(
                  `${verificationError.message} Check My Orders before retrying.`
                )
              );
            }
          },

          modal: {
            ondismiss: () => {
              if (!paymentHandlerCalled) {
                reject(
                  new Error(
                    `Checkout was closed. Order #${gogreenOrderId} may remain pending. Your cart has been kept.`
                  )
                );
              }
            },
          },
        });

        checkout.on('payment.failed', (response) => {
          paymentHandlerCalled = true;

          reject(
            new Error(
              response.error?.description ||
                'Payment failed. Your cart has been kept.'
            )
          );
        });

        checkout.open();
      });
    } catch (err) {
      console.error('Checkout failed:', err);
      setError(
        err.message || 'Checkout failed. Please try again.'
      );

      try {
        await refreshCart();
      } catch (refreshError) {
        console.error(
          'Could not refresh cart:',
          refreshError.message
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div
          className="spinner-border text-success"
          role="status"
        />
        <p className="mt-3">Loading your cart…</p>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="container py-5 text-center">
        <h2>Your cart is empty</h2>
        <p>Add some products before checking out.</p>
        <Link to="/shop" className="btn btn-success">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-4 py-lg-5">
      <div className="mb-4">
        <Link to="/cart" className="text-decoration-none">
          ← Back to cart
        </Link>

        <h1 className="mt-3">Checkout</h1>

        <p className="text-muted">
          Confirm your delivery details and choose your payment
          method.
        </p>
      </div>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-7">
          <form
            onSubmit={handleSubmit}
            className="card border-0 shadow-sm"
          >
            <div className="card-body p-4">
              <h2 className="h5 mb-4">Delivery details</h2>

              <div className="mb-3">
                <label
                  htmlFor="shippingName"
                  className="form-label"
                >
                  Full name
                </label>

                <input
                  id="shippingName"
                  name="shippingName"
                  className="form-control"
                  autoComplete="name"
                  value={shippingInfo.shippingName}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="shippingPhone"
                  className="form-label"
                >
                  Phone number
                </label>

                <input
                  id="shippingPhone"
                  name="shippingPhone"
                  type="tel"
                  className="form-control"
                  autoComplete="tel"
                  value={shippingInfo.shippingPhone}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="shippingAddress"
                  className="form-label"
                >
                  Delivery address
                </label>

                <textarea
                  id="shippingAddress"
                  name="shippingAddress"
                  className="form-control"
                  rows={4}
                  autoComplete="street-address"
                  value={shippingInfo.shippingAddress}
                  onChange={updateField}
                  required
                />
              </div>

              <h2 className="h5 mb-3">Payment method</h2>

              <div className="form-check border rounded-3 p-3 ps-5 mb-3">
                <input
                  id="cod"
                  type="radio"
                  name="paymentMethod"
                  value="Cash on Delivery"
                  className="form-check-input"
                  checked={
                    shippingInfo.paymentMethod ===
                    'Cash on Delivery'
                  }
                  onChange={updateField}
                  disabled={submitting}
                />

                <label
                  htmlFor="cod"
                  className="form-check-label"
                >
                  <strong>Cash on Delivery</strong>
                  <span className="d-block text-muted small">
                    Pay when your order arrives.
                  </span>
                </label>
              </div>

              <div className="form-check border rounded-3 p-3 ps-5 mb-4">
                <input
                  id="razorpay"
                  type="radio"
                  name="paymentMethod"
                  value="Razorpay"
                  className="form-check-input"
                  checked={
                    shippingInfo.paymentMethod === 'Razorpay'
                  }
                  onChange={updateField}
                  disabled={submitting}
                />

                <label
                  htmlFor="razorpay"
                  className="form-check-label"
                >
                  <strong>Pay online with Razorpay</strong>
                  <span className="d-block text-muted small">
                    Use the payment methods enabled in your
                    Razorpay test account.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="btn btn-success btn-lg w-100"
                disabled={submitting || !items.length}
              >
                {submitting
                  ? 'Processing…'
                  : shippingInfo.paymentMethod === 'Razorpay'
                    ? 'Continue to secure payment'
                    : 'Place COD order'}
              </button>

              <p className="text-muted small mt-3 mb-0">
                Online payments are confirmed by the GoGreen
                backend.
              </p>
            </div>
          </form>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h2 className="h5 mb-4">Order summary</h2>

              {items.map((item) => (
                <div
                  key={item.id}
                  className="d-flex justify-content-between gap-3 mb-3"
                >
                  <div>
                    <div className="fw-semibold">
                      {item.name}
                    </div>

                    <div className="text-muted small">
                      Qty: {item.quantity}
                      {item.size ? ` · Size: ${item.size}` : ''}
                    </div>
                  </div>

                  <div className="text-nowrap">
                    ₹
                    {Number(
                      item.subtotal ??
                        Number(item.price) *
                          Number(item.quantity)
                    ).toFixed(2)}
                  </div>
                </div>
              ))}

              <hr />

              <div className="d-flex justify-content-between mb-2">
                <span>Subtotal</span>
                <span>₹{Number(total).toFixed(2)}</span>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span>Delivery</span>
                <span className="text-success">Free</span>
              </div>

              <hr />

              <div className="d-flex justify-content-between fs-5 fw-bold">
                <span>Total</span>
                <span>₹{Number(total).toFixed(2)}</span>
              </div>

              <Link
                to="/cart"
                className="btn btn-outline-secondary w-100 mt-4"
              >
                Edit cart
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
