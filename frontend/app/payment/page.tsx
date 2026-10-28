
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type CartItem = {
  id?: number | string;
  product_id?: number | string;
  name?: string;
  price?: number | string;
  quantity?: number;
  image?: string | null;
};

type PaymentItem = {
  product_id: number | string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
};

type DeliveryAddress = {
  id: string | number;
  recipient_name?: string;
  full_name?: string;
  name?: string;
  phone?: string;
  address_line?: string;
  address_line1?: string;
  address_line2?: string;
  street?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  pincode?: string;
  address?: string;
  is_default?: boolean;
};

const money = (value: number) =>
  `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function persistPlacedOrder(orderData: Record<string, any>) {
  try {
    const saved = JSON.parse(localStorage.getItem("go-green-orders") || "[]");
    const orders = Array.isArray(saved) ? saved : [];

    const cartItems = Array.isArray(orderData.items) && orderData.items.length > 0
      ? orderData.items
      : [];

    const normalizedOrder = {
      id: orderData.id ?? orderData.orderId ?? orderData.order_id ?? `ORDER-${Date.now()}`,
      orderId: orderData.orderId ?? orderData.id ?? orderData.order_id ?? `ORDER-${Date.now()}`,
      orderDate: orderData.orderDate ?? new Date().toISOString(),
      date: orderData.date ?? new Date().toISOString(),
      status: orderData.status ?? "Order Placed",
      paymentMethod: orderData.paymentMethod ?? orderData.payment?.payment_method ?? "Cash on Delivery",
      paymentStatus: orderData.paymentStatus ?? orderData.payment?.payment_status ?? "pending",
      total: orderData.total ?? orderData.totalAmount ?? orderData.total_amount ?? 0,
      totalAmount: orderData.totalAmount ?? orderData.total_amount ?? orderData.total ?? 0,
      items: cartItems.length > 0
        ? cartItems.map((item: any) => {
            const rawPrice = item.price ?? item.unitPrice ?? item.unit_price ?? 0;
            const sanitizedPrice = Number(String(rawPrice).replace(/[₹,\s]/g, ""));
            const normalizedName = item.name ?? item.productName ?? item.product_name ?? item.title ?? "Product";

            return {
              id: item.product_id ?? item.id,
              product_id: item.product_id ?? item.id,
              productId: item.product_id ?? item.id,
              name: normalizedName,
              productName: normalizedName,
              product_name: normalizedName,
              title: item.title ?? normalizedName,
              image: item.image ?? item.imageUrl ?? item.image_url ?? "",
              imageUrl: item.imageUrl ?? item.image_url ?? item.image ?? "",
              image_url: item.image_url ?? item.imageUrl ?? item.image ?? "",
              quantity: Number(item.quantity ?? 1),
              price: Number.isFinite(sanitizedPrice) ? sanitizedPrice : 0,
              unitPrice: Number.isFinite(sanitizedPrice) ? sanitizedPrice : 0,
              unit_price: Number.isFinite(sanitizedPrice) ? sanitizedPrice : 0,
            };
          })
        : [],
    };

    localStorage.setItem(
      "go-green-orders",
      JSON.stringify([normalizedOrder, ...orders])
    );
  } catch (error) {
    console.error("Could not save placed order:", error);
  }
}

export default function PaymentPage() {
  const [cart, setCart] = useState<PaymentItem[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE">("ONLINE");
  const [loading, setLoading] = useState(true);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");

  const loadAddresses = useCallback(async () => {
    setLoadingAddresses(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session?.access_token) {
        setAddresses([]);
        setSelectedAddressId("");
        setError("Please sign in to view your saved delivery addresses.");
        return;
      }

      const response = await fetch("/api/addresses", {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json().catch(() => ({}));
      console.log("ORDER API RESPONSE", response.status, result);

      if (!response.ok) {
        throw new Error(result.error || "Could not load saved addresses.");
      }

      const rows: DeliveryAddress[] = Array.isArray(result)
        ? result
        : Array.isArray(result.addresses)
          ? result.addresses
          : [];

      setAddresses(rows);

      setSelectedAddressId((current) => {
        if (current && rows.some((item) => String(item.id) === current)) {
          return current;
        }

        const preferred = rows.find((item) => item.is_default) ?? rows[0];
        return preferred ? String(preferred.id) : "";
      });

      setError("");
    } catch (err) {
      setAddresses([]);
      setSelectedAddressId("");
      setError(
        err instanceof Error
          ? err.message
          : "Could not load saved addresses."
      );
    } finally {
      setLoadingAddresses(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadCheckout() {
      setLoading(true);

      try {
        const readItems = (key: string): CartItem[] => {
          const raw = localStorage.getItem(key);
          if (!raw) return [];

          const parsed: unknown = JSON.parse(raw);

          const rows = Array.isArray(parsed)
            ? parsed
            : parsed &&
                typeof parsed === "object" &&
                Array.isArray((parsed as any).items)
              ? (parsed as any).items
              : parsed &&
                  typeof parsed === "object" &&
                  Array.isArray((parsed as any).cart)
                ? (parsed as any).cart
                : [];

          return rows.filter(
            (item: unknown) => item && typeof item === "object"
          ) as CartItem[];
        };

        const primary = readItems("go-green-cart");
        const secondary = readItems("cart");
        const savedItems = primary.length > 0 ? primary : secondary;

        if (savedItems.length === 0) {
          if (!cancelled) {
            setCart([]);
            setError(
              "Your cart is empty. Go to Shop, add a product, then return to checkout."
            );
          }
        } else {
          const productsResponse = await fetch("/api/products", {
            cache: "no-store",
          });

          const productsResult = await productsResponse.json();

          if (!productsResponse.ok) {
            throw new Error(
              productsResult.error || "Could not load product details."
            );
          }

          const products: Array<Record<string, any>> =
            Array.isArray(productsResult.products)
              ? productsResult.products
              : [];

          const normalized: PaymentItem[] = savedItems.map((saved) => {
            const savedAny = saved as CartItem & Record<string, any>;
            const id = savedAny.product_id ?? savedAny.id;

            const product =
              savedAny.product && typeof savedAny.product === "object"
                ? savedAny.product
                : products.find(
                    (candidate) => String(candidate.id) === String(id)
                  );

            const rawPrice =
              savedAny.price ?? product?.price ?? savedAny.productPrice;

            const price =
              typeof rawPrice === "string"
                ? Number(rawPrice.replace(/[₹,\s]/g, ""))
                : Number(rawPrice);

            return {
              product_id: id ?? product?.id ?? "",
              name: String(
                savedAny.name ?? product?.name ?? savedAny.title ?? ""
              ),
              price,
              quantity: Number(savedAny.quantity ?? savedAny.qty ?? 1),
              image:
                String(
                  savedAny.image ??
                    product?.image ??
                    savedAny.imageUrl ??
                    ""
                ) || undefined,
            };
          });

          const validItems = normalized.filter(
            (item) =>
              String(item.product_id).trim() !== "" &&
              item.name.trim() !== "" &&
              Number.isFinite(item.price) &&
              item.price >= 0 &&
              Number.isInteger(item.quantity) &&
              item.quantity > 0
          );

          if (!cancelled) {
            setCart(validItems);
            setError(
              validItems.length === 0
                ? "Product details could not be loaded. Check your /api/products response and saved cart IDs."
                : ""
            );
          }
        }
      } catch (err) {
        console.error("Unable to load checkout cart:", err);

        if (!cancelled) {
          setCart([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load cart products."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      if (!cancelled) void loadAddresses();
    }

    void loadCheckout();

    return () => {
      cancelled = true;
    };
  }, [loadAddresses]);

  useEffect(() => {
    const selected = addresses.find((address) => String(address.id) === selectedAddressId);
    if (!selected) return;
    setCustomerName(selected.recipient_name || selected.full_name || selected.name || "");
    setCustomerPhone(selected.phone || "");
    // Do not automatically populate or display the saved full address.
  }, [addresses, selectedAddressId]);

  const hasSelectedAddress = addresses.some(
    (address) => String(address.id) === selectedAddressId
  );

  const hasCartItems = cart.length > 0;

  const isStaleCheckoutWarning =
    hasCartItems &&
    hasSelectedAddress &&
    /choose a delivery address and add items to your cart/i.test(error);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  function persistCart(nextCart: PaymentItem[]) {
    setCart(nextCart);
    try {
      localStorage.setItem("go-green-cart", JSON.stringify(nextCart));
      localStorage.setItem("cart", JSON.stringify(nextCart));
    } catch (storageError) {
      console.error("Could not update saved cart:", storageError);
    }
  }

  function changeQuantity(productId: string | number, delta: number) {
    const nextCart = cart
      .map((item) =>
        String(item.product_id) === String(productId)
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item
      );
    persistCart(nextCart);
  }

  function removeCartItem(productId: string | number) {
    const nextCart = cart.filter(
      (item) => String(item.product_id) !== String(productId)
    );
    persistCart(nextCart);
    if (nextCart.length === 0) {
      setError("Your cart is empty. Add products from the shop to continue.");
    }
  }

  async function placeOrder() {
    setError("");

    if (!cart.length) {
      setError("Your cart is empty. Add products before checkout.");
      return;
    }

    const selectedAddress = addresses.find(
      (item) => String(item.id) === selectedAddressId
    );

    if (!selectedAddress) {
      setError("Please add and select a delivery address before placing your order.");
      return;
    }

    setPlacingOrder(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const items = cart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
      }));

      const finishOrder = (
        newOrderId: string | number | undefined,
        savedOrder?: Record<string, any>
      ) => {
        if (savedOrder) {
          persistPlacedOrder(savedOrder);
        }

        sessionStorage.setItem(
          "go-green-last-order-id",
          String(newOrderId ?? "")
        );
        localStorage.removeItem("cart");
        localStorage.removeItem("go-green-cart");
        setCart([]);
        window.location.href = newOrderId
          ? `/order-success?orderId=${encodeURIComponent(String(newOrderId))}`
          : "/order-success";
      };

      // Keep the existing Cash on Delivery flow unchanged.
      if (paymentMethod === "COD") {
        const response = await fetch("/api/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            address_id: selectedAddress.id,
            payment_method: "Cash on Delivery",
            items,
          }),
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            result.message || result.error || `Order failed (HTTP ${response.status}).`
          );
        }

        const newOrderId =
          result.order?.id ?? result.order?.order_id ?? result.order_id ?? result.id;

        persistPlacedOrder({
          id: newOrderId,
          orderId: newOrderId,
          status: result.order?.status ?? "Order Placed",
          paymentMethod: "Cash on Delivery",
          paymentStatus: result.payment?.payment_status ?? "pending",
          totalAmount: result.order?.total_amount ?? result.total ?? 0,
          total: result.order?.total_amount ?? result.total ?? 0,
          items: (result.items ?? cart).map((item: any) => ({
            product_id: item.product_id ?? item.id ?? item.productId,
            productId: item.product_id ?? item.id ?? item.productId,
            name: item.name ?? item.productName ?? item.product_name ?? item.title ?? "Product",
            productName: item.productName ?? item.product_name ?? item.name ?? item.title ?? "Product",
            product_name: item.product_name ?? item.productName ?? item.name ?? item.title ?? "Product",
            title: item.title ?? item.name ?? item.productName ?? item.product_name ?? "Product",
            quantity: Number(item.quantity ?? 1),
            price: Number(String(item.price ?? item.unitPrice ?? item.unit_price ?? 0).replace(/[₹,\s]/g, "")),
            unitPrice: Number(String(item.unitPrice ?? item.price ?? item.unit_price ?? 0).replace(/[₹,\s]/g, "")),
            image: item.image ?? item.imageUrl ?? item.image_url ?? "",
            imageUrl: item.imageUrl ?? item.image_url ?? item.image ?? "",
            image_url: item.image_url ?? item.imageUrl ?? item.image ?? "",
          })),
        });

        finishOrder(newOrderId);
        return;
      }

      // Load Razorpay Checkout only when the customer selects online payment.
      const razorpayWindow = window as typeof window & {
        Razorpay?: new (options: Record<string, any>) => {
          open: () => void;
        };
      };

      if (!razorpayWindow.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const existingScript = document.querySelector<HTMLScriptElement>(
            'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
          );

          if (existingScript) {
            existingScript.addEventListener("load", () => resolve(), { once: true });
            existingScript.addEventListener(
              "error",
              () => reject(new Error("Could not load Razorpay Checkout. Please try again.")),
              { once: true }
            );
            if (razorpayWindow.Razorpay) resolve();
            return;
          }

          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("Could not load Razorpay Checkout. Check your internet connection."));
          document.body.appendChild(script);
        });
      }

      if (!razorpayWindow.Razorpay) {
        throw new Error("Razorpay Checkout did not load. Please try again.");
      }

      // The server calculates the amount using current Supabase product prices.
      const createResponse = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          address_id: selectedAddress.id,
          items,
        }),
      });

      const createResult = await createResponse.json().catch(() => ({}));
      if (!createResponse.ok) {
        throw new Error(
          createResult.message || createResult.error || "Could not start online payment."
        );
      }

      if (
        !createResult.key_id ||
        !createResult.razorpay_order_id ||
        !createResult.order_id
      ) {
        throw new Error("The server returned incomplete Razorpay order details.");
      }

      const checkout = new razorpayWindow.Razorpay({
        key: createResult.key_id,
        amount: createResult.amount,
        currency: createResult.currency || "INR",
        name: "Go-Green Shop",
        description: "Order payment",
        order_id: createResult.razorpay_order_id,
        prefill: {
          name: createResult.customer?.name || selectedAddress.recipient_name || selectedAddress.full_name || selectedAddress.name || "",
          email: createResult.customer?.email || "",
          contact: createResult.customer?.contact || selectedAddress.phone || "",
        },
        theme: { color: "#eac96d" },
        handler: async (paymentResponse: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyResponse = await fetch("/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.access_token}`,
              },
              body: JSON.stringify({
                order_id: String(createResult.order_id),
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              }),
            });

            const verifyResult = await verifyResponse.json().catch(() => ({}));
            if (!verifyResponse.ok || !verifyResult.success) {
              throw new Error(
                verifyResult.message ||
                  "Payment was received but could not be verified. Please contact support before paying again."
              );
            }

            finishOrder(createResult.order_id, {
              id: createResult.order_id,
              orderId: createResult.order_id,
              status: "Order Placed",
              paymentMethod: "ONLINE",
              paymentStatus: "pending",
              totalAmount: Number(createResult.amount ?? 0) / 100,
              total: Number(createResult.amount ?? 0) / 100,
              items: cart.map((item) => ({
                product_id: item.product_id,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                image: item.image ?? "",
              })),
            });
          } catch (verifyError) {
            console.error("Razorpay verification failed:", verifyError);
            setError(
              verifyError instanceof Error
                ? verifyError.message
                : "Payment verification failed. Please contact support."
            );
            setPlacingOrder(false);
          }
        },
        modal: {
          ondismiss: () => setPlacingOrder(false),
        },
      });

      checkout.open();
    } catch (err) {
      console.error("PLACE ORDER FAILED:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place your order. Please try again."
      );
      setPlacingOrder(false);
    }
  }

  return (
    <main className="payment-page">
      <header className="checkout-header">
        <Link href="/" className="brand" aria-label="Go Green home">
          <img src="/images/logo.png.jpeg" alt="Go Green logo" className="brand-logo" />
          <span>GO GREEN COIRS</span>
        </Link>
        <div className="secure-checkout" aria-label="Secure checkout">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 4.6-2.8 7.8-7 10-4.2-2.2-7-5.4-7-10V6z"/><path d="m9 12 2 2 4-4"/></svg>
          <span>Secure Checkout</span>
        </div>
      </header>
      <div className="payment-container">
        <div className="hero-heading">
          <p className="eyebrow">ALMOST YOURS</p>
          <h1>Complete Your Order</h1>
          <p className="subtitle">Fill in your details and choose a payment method to place your order.</p>
        </div>

        <div className="checkout-steps" aria-label="Checkout progress">
          <div className="checkout-step active" aria-current="step">
            <span className="step-number">1</span>
            <span>Delivery Details</span>
          </div>
          <span className="step-line" aria-hidden="true" />
          <div className="checkout-step">
            <span className="step-number">2</span>
            <span>Payment Method</span>
          </div>
          <span className="step-line" aria-hidden="true" />
          <div className="checkout-step">
            <span className="step-number">3</span>
            <span>Review &amp; Place Order</span>
          </div>
        </div>

        {error && !isStaleCheckoutWarning && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="status">Loading your cart...</p>
        ) : (
          <div className="layout">
            <section className="panel">
              <div className="section-heading">
                <h2>Delivery Details</h2>
                <Link href="/addresses" className="manage-link">
                  + Add / Manage Address
                </Link>
              </div>

              {loadingAddresses ? (
                <div className="address-empty">Loading account details...</div>
              ) : addresses.length === 0 ? (
                <div className="address-empty">
                  <p>No saved delivery address was found for your account.</p>
                  <small>Add a delivery address to continue with checkout.</small>
                  <Link href="/addresses" className="gold-button">Add Delivery Address</Link>
                </div>
              ) : (
                <div className="delivery-form">
                  <div className="field-group full-width">
                    <label htmlFor="customer-name">Full name <span>*</span></label>
                    <input
                      id="customer-name"
                      type="text"
                      autoComplete="name"
                      value={customerName}
                      onChange={(event) => setCustomerName(event.target.value)}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="customer-phone">10-digit phone number <span>*</span></label>
                    <input
                      id="customer-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      maxLength={10}
                      value={customerPhone}
                      onChange={(event) => setCustomerPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="Enter phone number"
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="postal-code">Postal code <span>*</span></label>
                    <input
                      id="postal-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      value={postalCode}
                      onChange={(event) => setPostalCode(event.target.value)}
                      placeholder="e.g. 641001"
                      required
                    />
                  </div>
                  <div className="field-group full-width">
                    <label htmlFor="full-address">Full address <span>*</span></label>
                    <textarea
                      id="full-address"
                      autoComplete="street-address"
                      value={fullAddress}
                      onChange={(event) => setFullAddress(event.target.value)}
                      placeholder="House number, street name, landmark, etc."
                      rows={2}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="customer-city">City <span>*</span></label>
                    <input
                      id="customer-city"
                      type="text"
                      autoComplete="address-level2"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="e.g. Coimbatore"
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="customer-state">State <span>*</span></label>
                    <input
                      id="customer-state"
                      type="text"
                      autoComplete="address-level1"
                      value={stateName}
                      onChange={(event) => setStateName(event.target.value)}
                      placeholder="e.g. Tamil Nadu"
                      required
                    />
                  </div>
                  <p className="address-form-note">Your account name and phone number are shown above. Your full saved address is not displayed automatically.</p>
                  <Link href="/addresses" className="text-button manage-address-inline">Manage saved addresses</Link>
                </div>
              )}

              <div className="payment-section-heading">
                <span className="section-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>
                </span>
                <div>
                  <h2 className="payment-title">Payment Method</h2>
                  <p>Choose how you would like to pay.</p>
                </div>
              </div>

              <div className="payment-options-grid">
                <label className={`payment-option ${paymentMethod === "ONLINE" ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="payment-method"
                    checked={paymentMethod === "ONLINE"}
                    onChange={() => setPaymentMethod("ONLINE")}
                  />
                  <span className="payment-card-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></svg>
                  </span>
                  <span className="payment-copy">
                    <strong>Online Payment</strong>
                    <small>UPI, cards, net banking and more</small>
                  </span>
                  <span className="payment-check" aria-hidden="true">✓</span>
                  {paymentMethod === "ONLINE" && (
                    <div className="payment-extra">
                      <div className="payment-method-tags" aria-label="Available online payment types">
                        <span>UPI</span><span>VISA</span><span>Mastercard</span><span>Net Banking</span>
                      </div>
                      <div className="secure-payment-note">
                        <span className="secure-lock" aria-hidden="true">⌑</span>
                        <div><strong>Secure payment gateway</strong><small>Your payment information is encrypted and safe.</small></div>
                      </div>
                    </div>
                  )}
                </label>

                <label className={`payment-option ${paymentMethod === "COD" ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="payment-method"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />
                  <span className="payment-card-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5.5 9h1M17.5 15h1"/></svg>
                  </span>
                  <span className="payment-copy">
                    <strong>Cash on Delivery</strong>
                    <small>Pay when you receive your order</small>
                  </span>
                  <span className="payment-check" aria-hidden="true">✓</span>
                  {paymentMethod === "COD" && (
                    <div className="payment-extra cod-extra">
                      <div className="secure-payment-note">
                        <span className="secure-lock" aria-hidden="true">₹</span>
                        <div><strong>Pay on delivery</strong><small>Pay the order total when your items arrive.</small></div>
                      </div>
                    </div>
                  )}
                </label>
              </div>

              <button
                type="button"
                className="place-order-button"
                onClick={() => void placeOrder()}
                disabled={loading || placingOrder || loadingAddresses}
              >
                {placingOrder
                  ? paymentMethod === "COD" ? "Placing order..." : "Processing payment..."
                  : paymentMethod === "COD" ? "Place Cash on Delivery Order" : "Place Order"}
                {!placingOrder && <span aria-hidden="true"> →</span>}
              </button>

              {addresses.length === 0 && !loadingAddresses && (
                <p className="button-help">
                  Add a delivery address above to enable order placement.
                </p>
              )}

              <p className="note">
                {paymentMethod === "COD"
                  ? "Pay when your order is delivered. Your order will be confirmed after it is submitted."
                  : "Your order will be confirmed after your online payment is verified securely."}
              </p>
            </section>

            <aside className="panel summary">
              <div className="summary-heading">
                <div><h2>Your order</h2><p>The items you are about to order.</p></div>
                <span>{cart.reduce((sum, item) => sum + item.quantity, 0)} {cart.reduce((sum, item) => sum + item.quantity, 0) === 1 ? "item" : "items"}</span>
              </div>

              {cart.length === 0 ? (
                <div className="empty-order">
                  <p>Your cart is empty.</p>
                  <Link href="/shop" className="add-products-button">Add products</Link>
                </div>
              ) : (
                cart.map((item, index) => (
                  <div className="summary-item" key={`${item.product_id}-${index}`}>
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} />
                    ) : (
                      <div className="image-placeholder">GG</div>
                    )}

                    <div className="item-details">
                      <strong>{item.name}</strong>
                      <small>Quantity: {item.quantity}</small>
                      <small className="unit-price">{money(item.price)} each</small>
                      <div className="quantity-controls" aria-label={`Quantity for ${item.name}`}>
                        <button
                          type="button"
                          aria-label={`Decrease ${item.name} quantity`}
                          onClick={() => changeQuantity(item.product_id, -1)}
                          disabled={item.quantity <= 1}
                        >−</button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() => changeQuantity(item.product_id, 1)}
                        >+</button>
                      </div>
                    </div>

                    <div className="item-actions">
                      <strong className="item-total">{money(item.price * item.quantity)}</strong>
                      <button
                        type="button"
                        className="remove-item-button"
                        aria-label={`Remove ${item.name} from cart`}
                        title="Remove product"
                        onClick={() => removeCartItem(item.product_id)}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V4h6v2m-9 0 1 14h10l1-14M10 10v6m4-6v6" /></svg>
                      </button>
                    </div>
                  </div>
                ))
              )}

              <Link href="/shop" className="add-more-products">+ Add more products</Link>

              <div className="summary-row">
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div className="summary-row">
                <span>Delivery</span>
                <span>Free</span>
              </div>

              <div className="summary-total">
                <span>Total</span>
                <strong>{money(subtotal)}</strong>
              </div>
              <div className="summary-trust">
                <div><span className="trust-icon">✓</span><p><strong>Safe &amp; secure checkout</strong><small>Your details are used to process your order.</small></p></div>
                <div><span className="trust-icon">↗</span><p><strong>Online payment</strong><small>Pay securely through the payment gateway.</small></p></div>
                <div><span className="trust-icon">♧</span><p><strong>Natural coir products</strong><small>Thoughtfully made for everyday use.</small></p></div>
              </div>
              <p className="confirmation-note">By placing your order, you confirm that your delivery details are correct.</p>
            </aside>
          </div>
        )}
      </div>

      <section className="checkout-benefits" aria-label="Go Green shopping benefits">
        <div className="benefit-item">
          <span className="benefit-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M16 27C7 22 4 15 8 7c7 0 12 4 12 10M16 27c-1-7 2-13 9-18M8 19l8 3 9-13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div><h4>Eco Friendly Products</h4><p>Better for a greener planet</p></div>
        </div>

        <div className="benefit-item">
          <span className="benefit-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M3 8h17v16H3zM20 13h5l5 6v5H20z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="9" cy="25" r="3" stroke="currentColor" strokeWidth="1.5" /><circle cx="25" cy="25" r="3" stroke="currentColor" strokeWidth="1.5" /></svg>
          </span>
          <div><h4>Free Delivery</h4><p>On all orders</p></div>
        </div>

        <div className="benefit-item">
          <span className="benefit-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M16 3 27 7v8c0 7-5 11-11 14C10 26 5 22 5 15V7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="m10 16 4 4 8-9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div><h4>Secure Payment</h4><p>100% safe &amp; secure</p></div>
        </div>

        <div className="benefit-item">
          <span className="benefit-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M16 27V15M16 20C8 20 5 15 5 10c7 0 11 4 11 10M16 17c0-7 4-11 11-11 0 7-4 11-11 11M3 27h26l-3-6H6z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div><h4>Support Sustainable Living</h4><p>Every purchase makes a difference</p></div>
        </div>
      </section>

      <style jsx>{`
        :global(*) { box-sizing: border-box; }
        :global(html), :global(body) {
          margin: 0; min-height: 100%;
          font-family: Inter, Geist, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
        }
        .payment-page {
          min-height: 100vh; width: 100%; padding: 0 24px 36px;
          color: #f5f7f3; background-color: #061b11;
          background-image: linear-gradient(115deg, rgba(3, 24, 16, .76), rgba(3, 24, 16, .58)), url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png");
          background-position: center top; background-size: cover; background-attachment: fixed;
          font-family: Inter, Geist, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-size: 15px; line-height: 1.5; overflow-x: clip;
        }
        .checkout-header {
          width: calc(100% + 48px); margin: 0 -24px 28px; min-height: 62px;
          padding: 12px clamp(22px, 8vw, 140px); display: flex; align-items: center;
          justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(234,201,109,.24);
          background: rgba(3,24,16,.78); backdrop-filter: blur(16px);
        }
        .brand { display: inline-flex; align-items: center; gap: 10px; color: #f2d16f; text-decoration: none; font-size: 19px; font-weight: 750; letter-spacing: -.035em; white-space: nowrap; }
        .brand-logo { display: block; width: 34px; height: 34px; object-fit: contain; border-radius: 50%; }
        .secure-checkout { display: inline-flex; align-items: center; gap: 8px; color: #d8e0d8; font-size: 13px; font-weight: 500; }
        .secure-checkout svg { width: 19px; height: 19px; fill: none; stroke: #eac96d; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
        .payment-container { width: min(1280px, 100%); margin: 0 auto; min-width: 0; }
        .hero-heading { padding: 0 12px; }
        .eyebrow { margin: 0 0 2px; color: #d3d8cd; font-size: 11px; font-weight: 650; letter-spacing: .22em; }
        h1 { margin: 0; color: #f1cf6b; font-size: clamp(34px, 4vw, 54px); font-weight: 760; line-height: 1.08; letter-spacing: -.045em; }
        .subtitle { margin: 10px 0 0; color: #d2d9d0; font-size: 15px; line-height: 1.6; }
        .checkout-steps { display: flex; align-items: center; justify-content: center; gap: clamp(12px, 2.5vw, 34px); margin: 24px auto 22px; padding: 0 12px; flex-wrap: wrap; }
        .checkout-step { display: flex; align-items: center; gap: 10px; color: #d0d8d0; font-size: 13px; font-weight: 550; white-space: nowrap; }
        .step-number { display: grid; place-items: center; width: 32px; height: 32px; border: 1px solid rgba(232,240,232,.6); border-radius: 50%; background: rgba(3,24,16,.56); color: #f5f7f3; font-size: 14px; font-weight: 650; }
        .checkout-step.active { color: #f3d16d; font-weight: 700; }
        .checkout-step.active .step-number { border-color: #f3d16d; background: #f3d16d; color: #082218; }
        .step-line { width: clamp(28px, 5vw, 72px); height: 1px; background: rgba(234,201,109,.58); }
        .layout { display: grid; grid-template-columns: minmax(0, 1.28fr) minmax(340px, .82fr); gap: 18px; align-items: start; width: 100%; }
        .panel { min-width: 0; width: 100%; padding: 24px; border: 1px solid rgba(150,190,164,.32); border-radius: 18px; background: rgba(2,31,23,.92); box-shadow: 0 16px 42px rgba(0,0,0,.16); backdrop-filter: blur(14px); }
        h2 { margin: 0; color: #f5f7f3; font-size: 27px; font-weight: 720; line-height: 1.2; letter-spacing: -.035em; }
        .section-heading { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 18px; }
        .manage-link { color: #f1cf6b; font-size: 14px; font-weight: 600; text-decoration: none; white-space: nowrap; }
        .manage-link:hover, .text-button:hover { color: #ffe69a; }
        .address-empty { padding: 20px; border: 1px solid rgba(150,190,164,.25); border-radius: 13px; background: rgba(0,15,11,.32); }
        .address-empty p { margin: 0 0 8px; }
        .address-empty small, .note, .button-help { display: block; color: #b9c8bf; font-size: 12px; line-height: 1.65; }
        .gold-button { display: inline-block; margin-top: 16px; padding: 12px 18px; border-radius: 9px; background: #f1cf6b; color: #082218; text-decoration: none; font-weight: 700; }
        .address-list { display: grid; gap: 10px; }
        .delivery-form { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 14px 18px; }
        .field-group { display: grid; gap: 7px; min-width: 0; }
        .field-group.full-width { grid-column: 1 / -1; }
        .field-group label { color: #f3f6f0; font-size: 13px; font-weight: 700; }
        .field-group label span { color: #f17b6c; }
        .field-group input, .field-group textarea { width: 100%; min-width: 0; border: 1px solid rgba(177,205,186,.32); border-radius: 10px; padding: 13px 14px; color: #f5f7f3; background: rgba(0,20,14,.34); outline: none; font: inherit; font-size: 14px; transition: border-color .15s ease, box-shadow .15s ease; }
        .field-group textarea { resize: vertical; min-height: 58px; }
        .field-group input::placeholder, .field-group textarea::placeholder { color: #91a39a; }
        .field-group input:focus, .field-group textarea:focus { border-color: #f1cf6b; box-shadow: 0 0 0 3px rgba(241,207,107,.1); }
        .address-form-note { grid-column: 1 / -1; margin: 0; color: #b9c8bf; font-size: 11px; line-height: 1.5; }
        .manage-address-inline { grid-column: 1 / -1; justify-self: start; }
        .address-option { display: flex; align-items: center; gap: 14px; min-height: 68px; padding: 16px; border: 1px solid rgba(234,201,109,.75); border-radius: 12px; background: rgba(0,20,14,.24); cursor: pointer; }
        .address-option.selected { border-color: #f1cf6b; background: rgba(13,72,48,.32); }
        input[type="radio"] { margin: 0; accent-color: #f1cf6b; flex-shrink: 0; width: 17px; height: 17px; }
        .address-name-wrap { display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%; min-width: 0; }
        .address-name { color: #f5f7f3; font-size: 17px; font-weight: 650; }
        .address-account-details { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; }
        .address-option small, .payment-option small { color: #b9c8bf; font-size: 13px; line-height: 1.5; }
        .address-option .address-phone { color: #cbd8cf; font-size: 14px; font-weight: 450; }
        .text-button { justify-self: start; border: 0; background: transparent; color: #f1cf6b; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; padding: 5px 0; font: inherit; font-size: 13px; }
        .payment-section-heading { display: flex; align-items: center; gap: 14px; margin: 28px 0 16px; }
        .section-icon { display: grid; place-items: center; width: 46px; height: 46px; flex: 0 0 auto; border-radius: 50%; background: rgba(234,201,109,.12); color: #f1cf6b; }
        .section-icon svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
        .payment-title { font-size: 25px; }
        .payment-section-heading p { margin: 4px 0 0; color: #b9c8bf; font-size: 13px; }
        .payment-options-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; align-items: start; }
        .payment-option { display: grid; grid-template-columns: 18px 30px minmax(0,1fr) auto; align-items: center; gap: 12px; padding: 16px; border: 1px solid rgba(150,190,164,.28); border-radius: 12px; background: rgba(1,20,14,.28); cursor: pointer; min-width: 0; }
        .payment-option.selected { border-color: #f1cf6b; box-shadow: inset 0 0 0 1px rgba(241,207,107,.08); }
        .payment-card-icon svg { display: block; width: 30px; height: 26px; fill: none; stroke: #f3f5ef; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
        .payment-copy { display: grid; gap: 3px; min-width: 0; }
        .payment-copy strong { font-size: 16px; font-weight: 700; }
        .payment-check { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: #f1cf6b; color: #082218; font-weight: 800; }
        .payment-extra { grid-column: 1 / -1; width: 100%; border-top: 1px solid rgba(150,190,164,.2); padding-top: 14px; margin-top: 2px; }
        .cod-extra { padding-top: 12px; }
        .payment-method-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
        .payment-method-tags span { padding: 6px 10px; border: 1px solid rgba(220,230,221,.18); border-radius: 7px; color: #e9eee8; background: rgba(255,255,255,.045); font-size: 11px; font-weight: 650; }
        .secure-payment-note { display: flex; align-items: center; gap: 10px; }
        .secure-lock { display: grid; place-items: center; width: 25px; height: 25px; border-radius: 7px; background: #f1cf6b; color: #082218; font-size: 18px; font-weight: 800; }
        .secure-payment-note div { display: grid; gap: 2px; }
        .secure-payment-note strong { color: #f1cf6b; font-size: 13px; font-weight: 650; }
        .secure-payment-note small { color: #b9c8bf; font-size: 12px; }
        .place-order-button { width: 100%; margin-top: 14px; padding: 15px 18px; border: 0; border-radius: 10px; background: linear-gradient(135deg,#f6d875,#eac252); color: #082218; font-size: 16px; font-weight: 750; cursor: pointer; transition: transform .18s ease, filter .18s ease; }
        .place-order-button:hover:not(:disabled) { filter: brightness(1.04); transform: translateY(-1px); }
        .place-order-button:disabled { cursor: not-allowed; opacity: .55; }
        .button-help { text-align: center; margin-top: 10px; }
        .note { text-align: left; margin: 12px 0 0; }
        .summary {
          padding: 22px;
          color: #12372b;
          background: #ffffff;
          border: 1px solid #e4e9e2;
          box-shadow: 0 16px 40px rgba(0, 0, 0, .14);
        }
        .summary .summary-heading {
          background: #eef4e9;
          border-color: #e4ecdf;
        }
        .summary .summary-heading h2 { color: #103d2f; }
        .summary .summary-heading p,
        .summary .summary-heading > span { color: #68756f; }
        .summary .summary-item { border-bottom-color: #e7ece7; }
        .summary .item-details strong,
        .summary .item-total { color: #15382d; }
        .summary .item-details small { color: #6b7771; }
        .summary .item-details .unit-price { color: #9a7415 !important; }
        .summary .summary-row { color: #58665f; border-bottom-color: #e7ece7; }
        .summary .summary-row strong { color: #15382d; }
        .summary .summary-total { color: #0e4b37; background: #eaf2e4; }
        .summary .summary-total strong { color: #0e5a40; }
        .summary .summary-trust strong { color: #17392e; }
        .summary .summary-trust small,
        .summary .confirmation-note { color: #69756f; }
        .summary .trust-icon { color: #176747; }
        .summary .confirmation-note { border-top-color: #e4e9e4; }
        .quantity-controls { display: inline-flex; align-items: center; gap: 0; width: fit-content; margin-top: 5px; border: 1px solid #d5ded6; border-radius: 7px; overflow: hidden; background: #f7faf6; }
        .quantity-controls button { width: 29px; height: 27px; border: 0; background: #eef3ec; color: #15382d; font-size: 19px; line-height: 1; cursor: pointer; }
        .quantity-controls button:hover:not(:disabled) { background: #dfe9dc; }
        .quantity-controls button:disabled { opacity: .4; cursor: not-allowed; }
        .quantity-controls span { min-width: 30px; text-align: center; color: #15382d; font-size: 13px; font-weight: 650; }
        .item-actions { display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; align-self: stretch; gap: 8px; }
        .remove-item-button { display: grid; place-items: center; width: 30px; height: 30px; padding: 5px; border: 0; border-radius: 7px; background: transparent; color: #63736b; cursor: pointer; }
        .remove-item-button:hover { background: #fff0ed; color: #bd3428; }
        .remove-item-button svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
        .add-more-products { display: inline-flex; margin: 13px 0 4px; color: #176747; font-size: 13px; font-weight: 700; text-decoration: none; }
        .add-more-products:hover { text-decoration: underline; }
        .empty-order { padding: 18px 8px; color: #58665f; }
        .add-products-button { display: inline-flex; margin-top: 8px; padding: 10px 14px; border-radius: 8px; background: #0e6548; color: white; text-decoration: none; font-weight: 700; }

        .summary-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 15px 16px; margin-bottom: 8px; border: 1px solid rgba(150,190,164,.12); border-radius: 12px; background: rgba(13,72,48,.28); }
        .summary-heading h2 { font-size: 25px; }
        .summary-heading p { margin: 5px 0 0; color: #b9c8bf; font-size: 12px; }
        .summary-heading > span { color: #b9c8bf; font-size: 12px; white-space: nowrap; }
        .summary-item { display: grid; grid-template-columns: 82px minmax(0,1fr) auto; align-items: center; gap: 13px; padding: 16px 4px; border-bottom: 1px solid rgba(150,190,164,.2); min-width: 0; }
        .summary-item img, .image-placeholder { width: 82px; height: 82px; object-fit: contain; border-radius: 10px; background: #fff; flex-shrink: 0; }
        .image-placeholder { display: grid; place-items: center; color: #176b3a; font-weight: 800; }
        .item-details { display: grid; gap: 5px; min-width: 0; }
        .item-details strong { font-size: 14px; line-height: 1.4; font-weight: 700; overflow-wrap: anywhere; }
        .item-details small { font-size: 12px; color: #b9c8bf; }
        .item-details .unit-price { color: #f1cf6b !important; }
        .item-total { justify-self: end; white-space: nowrap; font-size: 14px; font-weight: 700; }
        .summary-row, .summary-total { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 13px 4px; border-bottom: 1px solid rgba(150,190,164,.18); width: 100%; }
        .summary-row { color: #cbd5cd; font-size: 14px; }
        .summary-row strong { color: #f5f7f3; }
        .summary-total { margin-top: 8px; padding: 15px 12px; border: 0; border-radius: 10px; background: rgba(13,72,48,.4); font-size: 23px; font-weight: 750; }
        .summary-total strong { color: #f1cf6b; font-size: 27px; }
        .summary-trust { display: grid; gap: 14px; margin-top: 20px; }
        .summary-trust > div { display: flex; align-items: center; gap: 12px; }
        .trust-icon { display: grid; place-items: center; width: 28px; height: 28px; color: #f1cf6b; font-size: 22px; font-weight: 700; }
        .summary-trust p { display: grid; gap: 2px; margin: 0; }
        .summary-trust strong { font-size: 12px; font-weight: 700; }
        .summary-trust small { color: #b9c8bf; font-size: 11px; line-height: 1.4; }
        .confirmation-note { margin: 18px 0 0; padding-top: 14px; border-top: 1px solid rgba(150,190,164,.18); color: #aebeb4; font-size: 11px; line-height: 1.6; }
        .alert { margin: 18px 0; padding: 14px 16px; border-radius: 9px; line-height: 1.6; }
        .error { border: 1px solid #a7372c; background: #301610; color: #ffaaa0; }
        .status { color: #d2d9d0; }
        .checkout-benefits { width: min(1280px,100%); margin: 20px auto 0; padding: 17px 12px; display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 15px; border: 1px solid rgba(150,190,164,.28); border-radius: 16px; background: rgba(2,31,23,.88); box-sizing: border-box; backdrop-filter: blur(12px); }
        .benefit-item { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 3px 10px; }
        .benefit-icon { display: flex; flex-shrink: 0; width: 35px; height: 35px; align-items: center; justify-content: center; color: #f1cf6b; }
        .benefit-icon svg { display: block; width: 31px; height: 31px; }
        .benefit-item h4 { margin: 0 0 3px; color: #f1cf6b; font-size: 12px; font-weight: 700; line-height: 1.35; }
        .benefit-item p { margin: 0; color: #c4d0c7; font-size: 11px; line-height: 1.45; }
        @media (max-width: 1000px) {
          .payment-page { padding: 0 16px 24px; background-attachment: scroll; }
          .checkout-header { width: calc(100% + 32px); margin: 0 -16px 24px; padding: 12px 22px; }
          .layout { grid-template-columns: minmax(0,1fr); }
          .summary { order: 2; }
          .checkout-benefits { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .payment-container { max-width: 760px; }
        }
        @media (max-width: 560px) {
          .payment-page { padding: 0 10px 18px; }
          .checkout-header { width: calc(100% + 20px); margin: 0 -10px 22px; padding: 11px 14px; }
          .brand { font-size: 15px; gap: 7px; }
          .brand-logo { width: 29px; height: 29px; }
          .secure-checkout { font-size: 11px; }
          .hero-heading { padding: 0 3px; }
          h1 { font-size: clamp(30px,8vw,40px); }
          .subtitle { font-size: 13px; }
          .checkout-steps { justify-content: flex-start; gap: 8px; margin: 20px 0; padding: 0 2px; }
          .checkout-step { gap: 6px; font-size: 10px; }
          .step-number { width: 27px; height: 27px; font-size: 12px; }
          .step-line { width: 13px; }
          .panel { padding: 17px 14px; border-radius: 14px; }
          h2, .payment-title { font-size: 21px; }
          .section-heading { align-items: flex-start; }
          .manage-link { white-space: normal; text-align: right; font-size: 12px; }
          .address-name { font-size: 15px; }
          .delivery-form { grid-template-columns: minmax(0,1fr); gap: 12px; }
          .field-group.full-width { grid-column: auto; }
          .field-group input, .field-group textarea { font-size: 14px; padding: 12px; }
          .payment-options-grid { grid-template-columns: minmax(0,1fr); }
          .payment-option { grid-template-columns: 17px 25px minmax(0,1fr) auto; gap: 8px; padding: 13px 10px; }
          .payment-copy strong { font-size: 14px; }
          .payment-copy small { font-size: 11px; }
          .payment-method-tags { gap: 5px; }
          .payment-method-tags span { font-size: 10px; padding: 5px 7px; }
          .summary { padding: 12px; }
          .summary-heading { padding: 12px; }
          .summary-heading h2 { font-size: 21px; }
          .summary-item { grid-template-columns: 64px minmax(0,1fr) auto; gap: 10px; }
          .summary-item img, .image-placeholder { width: 64px; height: 68px; }
          .item-actions { grid-column: 3; grid-row: 1 / span 2; }
          .item-total { grid-column: auto; justify-self: end; }
          .quantity-controls button { width: 25px; }
          .summary-total { font-size: 20px; }
          .summary-total strong { font-size: 23px; }
          .checkout-benefits { grid-template-columns: minmax(0,1fr); gap: 10px; padding: 13px; }
          .benefit-item { padding: 3px; }
        }

        .payment-page {
          color: #173c2e;
          background-color: #092b1d;
          background-image:
            linear-gradient(115deg, rgba(3, 24, 16, .78), rgba(3, 35, 23, .62)),
            url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png");
          background-position: center, center;
          background-size: cover;
          background-repeat: no-repeat;
          background-attachment: fixed;
        }
        .checkout-header {
          border-bottom: 1px solid rgba(234, 201, 109, .24);
          background:
            linear-gradient(100deg, rgba(3, 24, 16, .94), rgba(4, 43, 28, .82)),
            url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png") center 28% / cover;
          box-shadow: 0 8px 26px rgba(0, 0, 0, .16);
        }
        .brand { color: #f1cf6b; }
        .secure-checkout { color: #e0e9df; }
        .secure-checkout svg { stroke: #f1cf6b; }
        .hero-heading {
          position: relative;
          overflow: hidden;
          padding: clamp(30px, 5vw, 56px) clamp(22px, 5vw, 58px);
          border: 1px solid rgba(255, 255, 255, .2);
          border-radius: 24px;
          background:
            linear-gradient(100deg, rgba(4, 33, 23, .86), rgba(7, 48, 32, .55)),
            url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png") center 48% / cover;
          box-shadow: 0 18px 42px rgba(26, 55, 39, .16);
        }
        .hero-heading::after {
          position: absolute;
          right: 7%;
          bottom: -96px;
          width: 250px;
          height: 250px;
          border: 1px solid rgba(241, 207, 107, .22);
          border-radius: 50%;
          content: "";
          pointer-events: none;
        }
        .eyebrow {
          display: inline-flex;
          margin: 0 0 12px;
          padding: 6px 10px;
          border: 1px solid rgba(255, 255, 255, .24);
          border-radius: 999px;
          background: rgba(255, 255, 255, .1);
          color: #f4d981;
          font-size: 10px;
          letter-spacing: .2em;
        }
        h1 {
          color: #fffdf4;
          font-size: clamp(36px, 5vw, 58px);
          text-wrap: balance;
        }
        .subtitle { max-width: 560px; margin-top: 12px; color: rgba(255, 255, 255, .82); }
        .checkout-steps {
          position: relative;
          width: fit-content;
          max-width: 100%;
          margin: 18px auto 26px;
          padding: 13px 22px;
          border: 1px solid rgba(234, 201, 109, .22);
          border-radius: 16px;
          background: rgba(5, 28, 19, .92);
          box-shadow: 0 10px 28px rgba(0, 0, 0, .2);
        }
        .checkout-step { color: #bdc9bf; }
        .step-number {
          border-color: rgba(228, 236, 228, .36);
          background: rgba(255, 255, 255, .04);
          color: #f2f6f0;
        }
        .checkout-step.active { color: #f1cf6b; }
        .checkout-step.active .step-number { border-color: #e8c65f; background: #e8c65f; color: #102719; }
        .step-line { background: rgba(234, 201, 109, .38); }
        .panel {
          border-color: rgba(234, 201, 109, .18);
          border-radius: 20px;
          background: linear-gradient(145deg, rgba(8, 34, 24, .97), rgba(5, 27, 19, .97));
          box-shadow: 0 18px 42px rgba(0, 0, 0, .2);
          backdrop-filter: blur(12px);
        }
        .panel h2 { color: #f4f7f1; }
        .manage-link, .text-button { color: #f1cf6b; }
        .manage-link:hover, .text-button:hover { color: #ffe69a; }
        .address-empty { border-color: rgba(174, 204, 181, .24); background: rgba(0, 20, 14, .42); color: #edf4ed; }
        .address-empty small, .note, .button-help { color: #c1d0c4; }
        .gold-button { background: #e8c65f; color: #102719; }
        .field-group label { color: #edf4ed; }
        .field-group input, .field-group textarea {
          border-color: rgba(177, 205, 186, .34);
          border-radius: 11px;
          background: rgba(0, 20, 14, .48);
          color: #f5f7f3;
        }
        .field-group input::placeholder, .field-group textarea::placeholder { color: #a7b9ac; }
        .field-group input:focus, .field-group textarea:focus {
          border-color: #f1cf6b;
          box-shadow: 0 0 0 3px rgba(241, 207, 107, .14);
        }
        .address-form-note { color: #b9c8bf; }
        .address-option { border-color: rgba(177, 205, 186, .3); background: rgba(0, 20, 14, .34); }
        .address-option.selected { border-color: #f1cf6b; background: rgba(13, 72, 48, .54); }
        input[type="radio"] { accent-color: #f1cf6b; }
        .address-name, .address-option .address-phone { color: #f0f5ef; }
        .address-option small, .payment-option small { color: #b9c8bf; }
        .payment-section-heading p { color: #b9c8bf; }
        .section-icon { background: rgba(234, 201, 109, .14); color: #f1cf6b; }
        .payment-option {
          border-color: rgba(150, 190, 164, .3);
          background: rgba(0, 20, 14, .38);
          transition: border-color .18s ease, background .18s ease, box-shadow .18s ease, transform .18s ease;
        }
        .payment-option:hover { border-color: rgba(241, 207, 107, .75); transform: translateY(-1px); }
        .payment-option.selected {
          border-color: #f1cf6b;
          background: rgba(13, 72, 48, .58);
          box-shadow: inset 0 0 0 1px rgba(241, 207, 107, .12);
        }
        .payment-card-icon svg { stroke: #f1cf6b; }
        .payment-copy strong { color: #f2f6f0; }
        .payment-check { background: #f1cf6b; color: #082218; }
        .payment-extra { border-top-color: rgba(150, 190, 164, .24); }
        .payment-method-tags span { border-color: rgba(220, 230, 221, .2); background: rgba(255, 255, 255, .06); color: #e9eee8; }
        .secure-lock { background: #f1cf6b; color: #082218; }
        .secure-payment-note strong { color: #f1cf6b; }
        .secure-payment-note small { color: #b9c8bf; }
        .place-order-button {
          border-radius: 12px;
          background: linear-gradient(135deg, #f1d478, #e5bf51);
          box-shadow: 0 8px 18px rgba(0, 0, 0, .2);
          color: #102719;
        }
        .place-order-button:hover:not(:disabled) { filter: brightness(1.06); transform: translateY(-2px); }
        .note { color: #b9c8bf; }
        .summary {
          position: sticky;
          top: 20px;
          border-color: rgba(234, 201, 109, .18);
          border-radius: 20px;
          color: #f5f7f3;
          background: linear-gradient(145deg, rgba(8, 34, 24, .98), rgba(5, 27, 19, .98));
          box-shadow: 0 18px 42px rgba(0, 0, 0, .22);
        }
        .summary .summary-heading { background: rgba(230, 241, 224, .12); border-color: rgba(209, 229, 204, .18); }
        .summary .summary-heading h2 { color: #f5f7f3; }
        .summary .summary-heading p, .summary .summary-heading > span { color: #c3d0c5; }
        .summary .summary-item { border-bottom-color: rgba(177, 205, 186, .22); }
        .summary .item-details strong, .summary .item-total { color: #f2f6f0; }
        .summary .item-details small { color: #b9c8bf; }
        .summary .item-details .unit-price { color: #f1cf6b !important; }
        .summary .summary-row { color: #cbd5cd; border-bottom-color: rgba(177, 205, 186, .2); }
        .summary .summary-row strong { color: #f2f6f0; }
        .summary .summary-total { color: #f1cf6b; background: rgba(20, 54, 35, .9); }
        .summary .summary-total strong { color: #f1cf6b; }
        .summary .summary-trust strong { color: #eef4ed; }
        .summary .summary-trust small, .summary .confirmation-note { color: #b9c8bf; }
        .summary .trust-icon { color: #f1cf6b; }
        .summary .confirmation-note { border-top-color: rgba(177, 205, 186, .2); }
        .quantity-controls { border-color: rgba(177, 205, 186, .28); background: rgba(0, 20, 14, .48); }
        .quantity-controls button { background: rgba(13, 72, 48, .6); color: #f2f6f0; }
        .quantity-controls button:hover:not(:disabled) { background: rgba(26, 105, 69, .8); }
        .quantity-controls span { color: #f2f6f0; }
        .add-more-products { color: #f1cf6b; }
        .add-products-button { background: #f1cf6b; color: #082218; }
        .alert { border-radius: 12px; }
        .status { color: #e0e9df; }
        .checkout-benefits {
          border-color: rgba(161, 197, 169, .3);
          background:
            linear-gradient(110deg, rgba(3, 37, 26, .94), rgba(5, 50, 34, .9)),
            url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png") center 68% / cover;
          box-shadow: 0 14px 34px rgba(0, 0, 0, .2);
          backdrop-filter: blur(12px);
        }
        .benefit-icon { color: #f1cf6b; }
        .benefit-item h4 { color: #f1cf6b; }
        .benefit-item p { color: #d1ddd3; }
        .remove-item-button { color: #c1d0c4; }
        .remove-item-button:hover { background: #fff0ed; color: #bd3428; }
        .field-group input:focus-visible,
        .field-group textarea:focus-visible,
        .place-order-button:focus-visible,
        .quantity-controls button:focus-visible,
        .remove-item-button:focus-visible,
        .manage-link:focus-visible,
        .text-button:focus-visible,
        .add-more-products:focus-visible {
          outline: 3px solid rgba(50, 129, 90, .35);
          outline-offset: 3px;
        }
        @media (max-width: 1000px) {
          .summary { position: static; }
          .payment-page { background-attachment: scroll; }
        }
        @media (max-width: 560px) {
          .hero-heading { padding: 28px 20px; border-radius: 18px; }
          .hero-heading::after { right: -120px; }
          .checkout-steps { width: 100%; justify-content: center; padding: 12px 8px; border-radius: 13px; }
          .step-line { width: 10px; }
          .panel { border-radius: 16px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .payment-option, .place-order-button { transition: none; }
          .payment-option:hover, .place-order-button:hover:not(:disabled) { transform: none; }
        }
      `}</style>
    </main>
  );
}
