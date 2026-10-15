import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { createOrderApi, fetchCurrentUser } from '../../services/api';
import { resolveProductImage } from '../../utils/imageHelper';
import '../../styles/cart.css';

function Cart() {
  const {
    items,
    itemCount,
    total,
    loading,
    actionLoading,
    error,
    refreshCart,
    updateQuantity,
    updateSize,
    removeFromCart,
    clearCartState,
    showNotification,
  } = useCart();

  const navigate = useNavigate();
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [shippingInfo, setShippingInfo] = useState({
    shippingName: 'Eco Customer',
    shippingPhone: '+91 98765 43210',
    shippingAddress: '123 Green Way, Eco City, India',
    paymentMethod: 'Cash on Delivery',
  });

  // Load user profile details for default checkout fields if available
  useEffect(() => {
    async function loadUser() {
      try {
        const u = await fetchCurrentUser();
        if (u) {
          setShippingInfo((prev) => ({
            ...prev,
            shippingName: u.name || prev.shippingName,
            shippingPhone: u.phone || prev.shippingPhone,
            shippingAddress: u.address || prev.shippingAddress,
          }));
        }
      } catch {
        // Fallback default guest values preserved
      }
    }
    loadUser();
  }, []);

  // Sync cart with backend on mount
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Modal accessibility: body scroll lock and ESC key dismissal
  useEffect(() => {
    if (checkoutModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape' && !placingOrder) {
          setCheckoutModalOpen(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow || '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [checkoutModalOpen, placingOrder]);

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    try {
      setPlacingOrder(true);
      const res = await createOrderApi(shippingInfo);
      if (res.success) {
        clearCartState();
        showNotification(`Order #${res.order?.orderNumber || ''} placed successfully!`, 'success');
        navigate('/shop/account/orders');
      }
    } catch (err) {
      console.error('Checkout failed:', err);
      showNotification(err.message || 'Failed to place order.', 'danger');
    } finally {
      setPlacingOrder(false);
      setCheckoutModalOpen(false);
    }
  };

  return (
    <div className="cart-view-page">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <div className="cart-breadcrumb">
          <Link to="/">Home</Link>
          <i className="bi bi-chevron-right"></i>
          <Link to="/shop">Shop</Link>
          <i className="bi bi-chevron-right"></i>
          <span className="current">Shopping Cart</span>
        </div>

        {/* Header Bar */}
        <div className="cart-header-row">
          <div>
            <h1 className="cart-main-title">Shopping Cart</h1>
            <span className="cart-count-badge">
              {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
            </span>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-outline-secondary rounded-pill px-3"
            onClick={refreshCart}
            disabled={actionLoading}
            title="Sync cart with database"
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Sync Cart
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="text-center py-5 my-5 bg-white rounded-4 shadow-sm">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading cart...</span>
            </div>
            <p className="text-muted mt-3">Connecting to database...</p>
          </div>
        ) : error ? (
          <div className="alert alert-warning text-center rounded-4 p-5 my-4" role="alert">
            <i className="bi bi-exclamation-triangle-fill fs-2 text-warning d-block mb-3"></i>
            <h4>Unable to load cart</h4>
            <p className="text-muted mb-3">{error}</p>
            <button className="btn-gogreen-primary" onClick={refreshCart}>
              Try Again
            </button>
          </div>
        ) : items.length === 0 ? (
          /* Empty Cart State */
          <div className="cart-empty-panel">
            <div className="cart-empty-icon">
              <i className="bi bi-bag-x"></i>
            </div>
            <h2 className="cart-empty-title">Your Cart is Empty</h2>
            <p className="cart-empty-desc">
              Looks like you haven't added any sustainable coir products to your cart yet. Explore our handcrafted collection to get started.
            </p>
            <Link to="/shop" className="btn-gogreen-primary">
              <i className="bi bi-shop"></i> Explore Products
            </Link>
          </div>
        ) : (
          /* Active Cart Items & Summary */
          <div className="row g-4 align-items-start">
            {/* Items Column */}
            <div className="col-12 col-lg-8">
              <div className="cart-items-card">
                <div className="table-responsive">
                  <table className="cart-table-modern">
                    <thead>
                      <tr>
                        <th style={{ minWidth: '220px' }}>Product</th>
                        <th>Size</th>
                        <th>Price</th>
                        <th style={{ minWidth: '130px' }}>Quantity</th>
                        <th>Subtotal</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id} className="cart-table-row">
                          {/* Product Info */}
                          <td>
                            <div className="cart-item-preview">
                              <Link to={`/product/${item.productId}`}>
                                <img
                                  src={resolveProductImage(item.image)}
                                  alt={item.name}
                                  className="cart-item-img-thumb"
                                />
                              </Link>
                              <div>
                                <Link
                                  to={`/product/${item.productId}`}
                                  className="cart-item-name"
                                >
                                  {item.name}
                                </Link>
                                <span className="cart-item-id">
                                  SKU: GG-{item.productId}
                                </span>
                                {(!item.inStock || (item.stockQuantity !== undefined && item.stockQuantity <= 0)) && (
                                  <span className="badge bg-danger-subtle text-danger small ms-2">Out of Stock</span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Size Selector */}
                          <td>
                            {item.availableVariants && item.availableVariants.length > 0 ? (
                              <select
                                className="cart-size-dropdown"
                                value={item.size || 'Standard'}
                                onChange={(e) => {
                                  const selectedVal = e.target.value;
                                  const matchedVar = item.availableVariants.find((v) => v.size === selectedVal);
                                  updateSize(item.id, selectedVal, matchedVar?.id);
                                }}
                                disabled={actionLoading}
                                aria-label={`Select size for ${item.name}`}
                              >
                                {item.availableVariants.map((v) => (
                                  <option key={v.id} value={v.size}>
                                    {v.size} (₹{Number(v.price).toFixed(0)})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="badge bg-light text-dark border px-3 py-2">
                                {item.size || 'Standard'}
                              </span>
                            )}
                          </td>

                          {/* Unit Price */}
                          <td>
                            <span className="fw-semibold text-dark">
                              ₹{Number(item.price).toFixed(0)}
                            </span>
                          </td>

                          {/* Quantity Controls */}
                          <td>
                            <div className="cart-qty-stepper">
                              <button
                                type="button"
                                className="cart-qty-btn"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                disabled={actionLoading || item.quantity <= 1}
                                aria-label="Decrease quantity"
                              >
                                −
                              </button>
                              <span className="cart-qty-val">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                className="cart-qty-btn"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                disabled={actionLoading || (item.stockQuantity !== undefined && item.quantity >= item.stockQuantity)}
                                aria-label="Increase quantity"
                                title={item.stockQuantity !== undefined && item.quantity >= item.stockQuantity ? `Max stock available (${item.stockQuantity})` : 'Increase quantity'}
                              >
                                +
                              </button>
                            </div>
                          </td>

                          {/* Line Item Subtotal */}
                          <td>
                            <strong className="text-success fs-6">
                              ₹{Number(item.subtotal).toFixed(0)}
                            </strong>
                          </td>

                          {/* Remove Action */}
                          <td>
                            <button
                              type="button"
                              className="cart-btn-remove"
                              onClick={() => removeFromCart(item.id)}
                              disabled={actionLoading}
                              title="Remove item"
                              aria-label={`Remove ${item.name} from cart`}
                            >
                              <i className="bi bi-trash3"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3 bg-light border-top d-flex justify-content-between align-items-center">
                  <Link to="/shop" className="btn btn-outline-secondary btn-sm rounded-pill px-3">
                    <i className="bi bi-arrow-left me-1"></i> Continue Shopping
                  </Link>
                  <span className="text-muted small">
                    <i className="bi bi-shield-check text-success me-1"></i> 100% Eco-Friendly Guarantee
                  </span>
                </div>
              </div>
            </div>

            {/* Order Summary Column */}
            <div className="col-12 col-lg-4">
              <div className="cart-summary-card">
                <h3 className="cart-summary-title">Order Summary</h3>

                <div className="cart-summary-line">
                  <span>Selected Items</span>
                  <span className="fw-semibold text-dark">{itemCount}</span>
                </div>

                <div className="cart-summary-line">
                  <span>Items Subtotal</span>
                  <span className="fw-semibold text-dark">₹{Number(total).toFixed(0)}</span>
                </div>

                <div className="cart-summary-line">
                  <span>Plastic-Free Delivery</span>
                  <span className="text-success fw-bold">FREE</span>
                </div>

                <div className="cart-summary-line total-line">
                  <span>Grand Total</span>
                  <span className="cart-summary-total-price">
                    ₹{Number(total).toFixed(0)}
                  </span>
                </div>

                {/* Checkout Trigger */}
                {items.some((it) => it.inStock === false || (it.stockQuantity !== undefined && it.stockQuantity < it.quantity)) && (
                  <div className="alert alert-warning py-2 px-3 small mt-3 mb-0" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-1"></i>
                    Some items in your cart have insufficient stock. Please adjust quantities before checkout.
                  </div>
                )}

                <button
                  type="button"
                  className="btn-gogreen-primary w-100 py-3 mt-4"
                  onClick={() => setCheckoutModalOpen(true)}
                  disabled={actionLoading || items.some((it) => it.inStock === false || (it.stockQuantity !== undefined && it.stockQuantity < it.quantity))}
                >
                  <i className="bi bi-shield-lock-fill"></i>
                  <span>Proceed to Checkout</span>
                </button>

                <div className="p-3 bg-light rounded-3 mt-3 text-muted small">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <i className="bi bi-lock-fill text-success"></i>
                    <span>No registration required for ordering</span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <i className="bi bi-arrow-repeat text-success"></i>
                    <span>7-Day Sustainable Return Policy</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Guest Delivery & Checkout Modal */}
        {checkoutModalOpen && (
          <div
            className="checkout-modal-backdrop"
            onClick={() => {
              if (!placingOrder) setCheckoutModalOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-modal-title"
          >
            <div className="checkout-modal-container" onClick={(e) => e.stopPropagation()}>
              <div className="checkout-modal-header">
                <h4 id="checkout-modal-title">
                  <i className="bi bi-box-seam me-2"></i> Confirm Delivery Details
                </h4>
                <button
                  type="button"
                  className="checkout-modal-close-btn"
                  onClick={() => setCheckoutModalOpen(false)}
                  disabled={placingOrder}
                  aria-label="Close modal"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleCheckoutSubmit}>
                <div className="checkout-modal-body">
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">Recipient Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={shippingInfo.shippingName}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, shippingName: e.target.value })}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">Contact Phone</label>
                    <input
                      type="tel"
                      className="form-control"
                      required
                      value={shippingInfo.shippingPhone}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, shippingPhone: e.target.value })}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">Shipping Destination Address</label>
                    <textarea
                      className="form-control"
                      rows="2"
                      required
                      value={shippingInfo.shippingAddress}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, shippingAddress: e.target.value })}
                    ></textarea>
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-bold small text-dark">Payment Method</label>
                    <select
                      className="form-select"
                      value={shippingInfo.paymentMethod}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, paymentMethod: e.target.value })}
                    >
                      <option value="Cash on Delivery">Cash on Delivery (Eco-Friendly)</option>
                      <option value="UPI / Online Demo">UPI / QR Payment (Demo)</option>
                    </select>
                  </div>

                  <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded-3 mb-4">
                    <span className="fw-bold text-dark">Total Amount:</span>
                    <span className="fs-4 fw-bold text-success">
                      ₹{Number(total).toFixed(0)}
                    </span>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary w-50 rounded-pill"
                      onClick={() => setCheckoutModalOpen(false)}
                      disabled={placingOrder}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-gogreen-primary w-50"
                      disabled={placingOrder}
                    >
                      {placingOrder ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                          Processing...
                        </>
                      ) : (
                        'Place Order'
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
