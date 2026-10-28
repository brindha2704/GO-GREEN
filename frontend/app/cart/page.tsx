"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  id: number | string;
  name: string;
  price: number;
  image: string;
  quantity: number;
};

type RawCartItem = Record<string, unknown>;

function normalizeCartItem(item: RawCartItem): CartItem {
  const product =
    item.product && typeof item.product === "object"
      ? (item.product as RawCartItem)
      : {};

  const rawId = item.id ?? item.product_id ?? product.id;
  const rawName = item.name ?? item.title ?? product.name ?? product.title;
  const rawPrice =
    item.price ??
    item.productPrice ??
    item.amount ??
    product.price ??
    product.productPrice;

  const parsedPrice =
    typeof rawPrice === "string"
      ? Number(rawPrice.replace(/[₹,\s]/g, ""))
      : Number(rawPrice);

  const parsedQuantity = Number(item.quantity ?? item.qty ?? 1);

  return {
    id:
      typeof rawId === "string" || typeof rawId === "number"
        ? rawId
        : String(rawName ?? "product"),
    name: String(rawName ?? "Eco-friendly Product"),
    price: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
    image: String(item.image ?? item.img ?? item.imageUrl ?? product.image ?? ""),
    quantity:
      Number.isInteger(parsedQuantity) && parsedQuantity > 0
        ? parsedQuantity
        : 1,
  };
}

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("go-green-cart") || "[]");

      if (Array.isArray(saved)) {
        setCart(
          saved
            .filter((item): item is RawCartItem => item && typeof item === "object")
            .map((item) => normalizeCartItem(item))
        );
      } else {
        setCart([]);
      }
    } catch (error) {
      console.error("Unable to read Go Green cart:", error);
      setCart([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  function saveCart(updatedCart: CartItem[]) {
    setCart(updatedCart);
    try {
      localStorage.setItem("go-green-cart", JSON.stringify(updatedCart));
    } catch (error) {
      console.error("Unable to save Go Green cart:", error);
    }
  }

  function increaseQuantity(id: CartItem["id"]) {
    saveCart(
      cart.map((item) =>
        String(item.id) === String(id)
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(id: CartItem["id"]) {
    saveCart(
      cart
        .map((item) =>
          String(item.id) === String(id)
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(id: CartItem["id"]) {
    saveCart(cart.filter((item) => String(item.id) !== String(id)));
  }

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  if (!loaded) {
    return (
      <main className="min-h-screen bg-[#061810] p-10 text-center text-white">
        Loading your cart...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#061810] px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/shop" className="text-sm text-[#dfbd6b] hover:text-white">
          ← Continue Shopping
        </Link>

        <div className="mt-6 border-b border-[#dfbd6b]/20 pb-6">
          <h1 className="text-3xl font-bold text-[#e4c56e] sm:text-4xl">
            Your Shopping Cart
          </h1>
          <p className="mt-3 text-gray-300">
            {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#dfbd6b]/30 bg-[#0b2418] p-12 text-center">
            <div className="text-5xl text-[#dfbd6b]">♧</div>
            <h2 className="mt-5 text-2xl font-semibold">Your cart is empty</h2>
            <p className="mt-3 text-gray-300">
              Discover our natural and eco-friendly products.
            </p>
            <Link
              href="/shop"
              className="mt-7 inline-block rounded-lg bg-[#dfbd6b] px-8 py-3 font-semibold text-[#061810] hover:bg-[#f0d78e]"
            >
              Explore Shop
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_350px]">
            <section className="space-y-4">
              {cart.map((item, index) => (
                <article
                  key={`${item.id}-${index}`}
                  className="flex flex-col gap-4 rounded-2xl border border-[#dfbd6b]/20 bg-[#0b2418] p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white sm:w-28">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <span className="p-2 text-sm text-gray-500">No image</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold">{item.name}</h2>
                    <p className="mt-2 text-[#e4c56e]">{formatMoney(item.price)} each</p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="mt-3 text-sm text-red-300 hover:text-red-200"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => decreaseQuantity(item.id)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="h-9 w-9 rounded-lg border border-[#dfbd6b]/50 hover:bg-[#dfbd6b] hover:text-[#061810]"
                    >
                      −
                    </button>
                    <span className="min-w-5 text-center">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => increaseQuantity(item.id)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="h-9 w-9 rounded-lg border border-[#dfbd6b]/50 hover:bg-[#dfbd6b] hover:text-[#061810]"
                    >
                      +
                    </button>
                  </div>

                  <p className="font-bold text-[#e4c56e] sm:min-w-24 sm:text-right">
                    {formatMoney(item.price * item.quantity)}
                  </p>
                </article>
              ))}
            </section>

            <aside className="h-fit rounded-2xl border border-[#dfbd6b]/30 bg-[#0b2418] p-6 lg:sticky lg:top-8">
              <h2 className="text-xl font-bold text-[#e4c56e]">Order Summary</h2>
              <div className="mt-6 flex justify-between text-gray-300">
                <span>Subtotal</span>
                <span>{formatMoney(subtotal)}</span>
              </div>
              <div className="mt-4 flex justify-between text-gray-300">
                <span>Delivery</span>
                <span className="text-green-300">Free</span>
              </div>
              <div className="my-5 border-t border-[#dfbd6b]/20" />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-[#e4c56e]">{formatMoney(subtotal)}</span>
              </div>

              {/* This matches the payment page shown in your screenshot. */}
              <Link
                href="/payment"
                className="mt-7 block rounded-lg bg-[#dfbd6b] px-5 py-3 text-center font-bold text-[#061810] hover:bg-[#f0d78e]"
              >
                Proceed to Checkout
              </Link>
              <Link
                href="/shop"
                className="mt-4 block text-center text-sm text-gray-300 hover:text-[#e4c56e]"
              >
                Continue Shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
