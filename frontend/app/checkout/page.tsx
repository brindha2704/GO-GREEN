
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

type CartItem = {
  id?: number | string;
  product_id?: number | string;
  name?: string;
  price?: number | string;
  quantity?: number;
  image?: string;
};

type Product = {
  id: number | string;
  name: string;
  price: number | string;
  image?: string | null;
  stock?: number;
};

type CheckoutItem = {
  product_id: number;
  name: string;
  price: number;
  quantity: number;
  image?: string;
};

const money = (value: number) =>
  `₹${value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export default function CheckoutPage() {
  const [cart, setCart] = useState<CheckoutItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    try {
      // Support both keys because the shop page may save to either one.
      const raw =
        localStorage.getItem("go-green-cart") ??
        localStorage.getItem("cart");

      if (!raw) {
        setCart([]);
        setError("Your cart is empty. Please return to the shop and add a product.");
        return;
      }

      const parsed: CartItem[] = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        setError("Your cart format is invalid. Please add products again.");
        return;
      }

      const normalized: CheckoutItem[] = parsed.map((item) => ({
        product_id: Number(item.product_id ?? item.id),
        name: String(item.name ?? ""),
        price: Number(item.price),
        quantity: Number(item.quantity ?? 1),
        image: item.image,
      }));

      const valid = normalized.every(
        (item) =>
          Number.isInteger(item.product_id) &&
          item.product_id > 0 &&
          item.name.length > 0 &&
          Number.isFinite(item.price) &&
          item.price >= 0 &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
      );

      if (!valid) {
        setError(
          "Your saved cart contains invalid product details. Please remove the affected items and add them again."
        );
        setCart([]);
        return;
      }

      setCart(normalized);
    } catch {
      setError("Unable to read your saved cart. Please add products again.");
      setCart([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  async function placeOrder() {
    setError("");
    setSuccess("");

    if (!cart.length) {
      setError("Your cart is empty. Please add products before checkout.");
      return;
    }

    if (!name.trim() || !phone.trim() || !address.trim()) {
      setError("Please fill in your name, phone number, and delivery address.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    setPlacingOrder(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          payment_method: "Cash on Delivery",
          items: cart.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to place your order.");
      }

      localStorage.removeItem("cart");
      localStorage.removeItem("go-green-cart");
      setCart([]);
      setSuccess("Your order was placed successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place your order. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <main className="checkout-page">
      <div className="checkout-container">
        <Link href="/" className="checkout-brand">
          <Image
            src="/images/logo.png.jpeg"
            alt="GoGreen logo"
            width={56}
            height={56}
            priority
          />
          <span>GoGreen</span>
        </Link>

        <Link href="/shop" className="continue-link">
          ← Continue Shopping
        </Link>

        <h1>Checkout</h1>
        <p className="checkout-subtitle">
          Review your items and delivery details before placing your order.
        </p>

        {error && <div className="checkout-alert">{error}</div>}
        {success && <div className="checkout-success">{success}</div>}

        {loading ? (
          <p>Loading your cart...</p>
        ) : (
          <div className="checkout-grid">
            <section className="checkout-panel">
              <h2>Delivery Details</h2>

              <label htmlFor="customer-name">Full Name</label>
              <input
                id="customer-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
              />

              <label htmlFor="customer-phone">Phone Number</label>
              <input
                id="customer-phone"
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="10-digit phone number"
                inputMode="numeric"
                autoComplete="tel"
              />

              <label htmlFor="customer-address">Delivery Address</label>
              <textarea
                id="customer-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your complete delivery address"
                autoComplete="street-address"
                rows={4}
              />
            </section>

            <section className="checkout-panel order-summary">
              <h2>Order Summary</h2>

              {cart.map((item) => (
                <div
                  className="summary-item"
                  key={item.product_id}
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>{money(item.price * item.quantity)}</strong>
                </div>
              ))}

              <div className="summary-row">
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div className="summary-row">
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="summary-total">
                <span>Total</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <button
                type="button"
                className="place-order-button"
                onClick={placeOrder}
                disabled={placingOrder || loading}
              >
                {placingOrder ? "Placing Order..." : "Place COD Order"}
              </button>

              <p className="checkout-note">
                Your order will be saved after the server accepts it.
              </p>
            </section>
          </div>
        )}
      </div>

      <style jsx>{`
        .checkout-page {
          min-height: 100vh;
          padding: 48px 24px;
          background:
            linear-gradient(rgba(6, 27, 17, 0.84), rgba(6, 27, 17, 0.92)),
            url("/images/hero/Golden%20Coconut%20Palm%20Canopy.png") center /
              cover fixed;
          color: #f8f5e9;
        }

        .checkout-container {
          max-width: 1240px;
          margin: auto;
        }

        .checkout-brand {
          display: flex;
          width: fit-content;
          align-items: center;
          gap: 12px;
          margin-bottom: 24px;
          color: #eac96d;
          font-size: 20px;
          font-weight: 700;
          text-decoration: none;
        }

        .checkout-brand :global(img) {
          border-radius: 50%;
          object-fit: contain;
        }

        .continue-link {
          color: #eac96d;
          text-decoration: none;
        }

        h1 {
          margin: 28px 0 8px;
          color: #eac96d;
          font-size: 38px;
        }

        .checkout-subtitle {
          margin-bottom: 28px;
        }

        .checkout-grid {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 28px;
          margin-top: 32px;
        }

        .checkout-panel {
          padding: 28px;
          border: 1px solid #47553b;
          border-radius: 18px;
          background: #0d281c;
        }

        h2 {
          margin: 0 0 24px;
          color: #eac96d;
          font-size: 23px;
        }

        label {
          display: block;
          margin: 18px 0 10px;
        }

        input,
        textarea {
          box-sizing: border-box;
          width: 100%;
          padding: 15px;
          border: 1px solid #53654e;
          border-radius: 9px;
          outline: none;
          background: #061b11;
          color: white;
          font: inherit;
        }

        input:focus,
        textarea:focus {
          border-color: #eac96d;
        }

        .summary-item,
        .summary-row,
        .summary-total {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 0;
          border-bottom: 1px solid #304538;
        }

        .summary-item strong,
        .summary-total strong {
          color: #eac96d;
        }

        .summary-total {
          margin-top: 8px;
          border-bottom: none;
          font-size: 21px;
          font-weight: bold;
        }

        .place-order-button {
          width: 100%;
          margin-top: 16px;
          padding: 17px;
          border: none;
          border-radius: 9px;
          background: #eac96d;
          color: #061b11;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
        }

        .place-order-button:disabled {
          cursor: wait;
          opacity: 0.65;
        }

        .checkout-note {
          color: #b6c2b7;
          font-size: 12px;
          line-height: 1.6;
          text-align: center;
        }

        .checkout-alert,
        .checkout-success {
          margin-top: 20px;
          padding: 16px;
          border-radius: 9px;
        }

        .checkout-alert {
          border: 1px solid #a7372c;
          background: #301610;
          color: #ffaaa0;
        }

        .checkout-success {
          border: 1px solid #2d8761;
          background: #103624;
          color: #b6f5d2;
        }

        @media (max-width: 800px) {
          .checkout-grid {
            grid-template-columns: 1fr;
          }

          .checkout-page {
            padding: 28px 16px;
          }

          .checkout-panel {
            padding: 20px;
          }
        }
      `}</style>
    </main>
  );
}
