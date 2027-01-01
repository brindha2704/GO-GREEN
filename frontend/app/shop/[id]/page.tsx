"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import Navbar from "@/app/components/Navbar";
import { getCurrentUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  description: string;
  stock: number;
  rating: number;
  ratingCount: number;
};

function getProductDimensions(description: string): string | null {
  const dimensions = description.match(
    /\b\d+(?:\.\d+)?\s*(?:(?:ft|feet|inches|inch|in|cm|m)\s*)?(?:x|×)\s*\d+(?:\.\d+)?\s*(?:ft|feet|inches|inch|in|cm|m)\b/i
  );

  return dimensions?.[0]
    .replace(/\s*(?:x|×)\s*/i, " × ")
    .replace(/\s+/g, " ") ?? null;
}

function readWishlistIds(): number[] {
  try {
    const savedIds: unknown = JSON.parse(
      localStorage.getItem("go-green-wishlist") ?? "[]"
    );
    return Array.isArray(savedIds)
      ? savedIds.filter((savedId): savedId is number => typeof savedId === "number")
      : [];
  } catch (error) {
    console.error("Could not read saved wishlist:", error);
    return [];
  }
}

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const isSaved = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("go-green-wishlist-change", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("go-green-wishlist-change", onChange);
      };
    },
    () => readWishlistIds().includes(productId),
    () => false
  );
  const dimensions = product ? getProductDimensions(product.description) : null;

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      if (!Number.isSafeInteger(productId) || productId <= 0) {
        setError("Product not found.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/products", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "Unable to load this product.");
        }

        const loadedProducts: Product[] = (result.products ?? []).map(
          (item: {
            id: string | number;
            name: string;
            category: string;
            price: string | number;
            original_price: string | number | null;
            image: string | null;
            description: string | null;
            stock: string | number | null;
            rating: string | number | null;
            rating_count: string | number | null;
          }) => ({
            id: Number(item.id),
            name: item.name,
            category: item.category,
            price: Number(item.price),
            originalPrice: Number(item.original_price ?? item.price),
            image: item.image || "/images/logo.png.jpeg",
            description: item.description ?? "",
            stock: Number(item.stock ?? 0),
            rating: Number(item.rating ?? 0),
            ratingCount: Number(item.rating_count ?? 0),
          })
        );
        const item = loadedProducts.find((entry) => entry.id === productId);

        if (!item) {
          setError("Product not found.");
          return;
        }

        if (!cancelled) {
          setProduct(item);
          setRelatedProducts(
            loadedProducts
              .filter((entry) => entry.id !== item.id)
              .sort(
                (left, right) =>
                  Number(right.category === item.category) -
                  Number(left.category === item.category)
              )
              .slice(0, 5)
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this product."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProduct();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  function toggleWishlist() {
    const saved = readWishlistIds();
    const nextSaved = isSaved
      ? saved.filter((savedId) => savedId !== productId)
      : [...new Set([...saved, productId])];

    localStorage.setItem("go-green-wishlist", JSON.stringify(nextSaved));
    window.dispatchEvent(new Event("go-green-wishlist-change"));
  }

  async function addToCart() {
    if (!product) return;

    setAddingToCart(true);
    setNotice("");

    try {
      const user = await getCurrentUser();
      if (!user) {
        localStorage.setItem(
          "go-green-pending-cart-product",
          String(product.id)
        );
        localStorage.setItem(
          "go-green-pending-cart-quantity",
          String(quantity)
        );
        router.push("/login?next=shop");
        return;
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        localStorage.setItem(
          "go-green-pending-cart-product",
          String(product.id)
        );
        localStorage.setItem(
          "go-green-pending-cart-quantity",
          String(quantity)
        );
        router.push("/login?next=shop");
        return;
      }

      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ product_id: product.id, quantity }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Unable to add product to cart.");
      }

      setNotice("Product added to cart.");
    } catch (addError) {
      console.error("Add product to cart failed:", addError);
      setNotice(
        addError instanceof Error
          ? addError.message
          : "Unable to add product to cart."
      );
    } finally {
      setAddingToCart(false);
    }
  }

  return (
    <main
      className="min-h-screen bg-cover bg-center bg-fixed text-[#f5f0df]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(3, 21, 14, 0.3), rgba(3, 21, 14, 0.5)), url('/images/hero/Golden Coconut Palm Canopy.png')",
      }}
    >
      <div className="bg-[#dfbd6b] px-4 py-1 text-center text-[9px] font-semibold uppercase tracking-[0.18em] text-[#173c2c]">
        Natural coir products · Eco-friendly living · GoGreen
      </div>
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75">
          <Link href="/" className="hover:text-[#e4c56e]">Home</Link>
          <span aria-hidden="true">›</span>
          <Link href="/shop" className="hover:text-[#e4c56e]">Shop</Link>
          <span aria-hidden="true">›</span>
          <span className="max-w-52 truncate text-[#f3e4a3] sm:max-w-none">
            {product?.name ?? "Product"}
          </span>
        </nav>

        {loading ? (
          <p className="py-24 text-center text-white/80">Loading product...</p>
        ) : error ? (
          <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-emerald-300/20 bg-[#062d21]/95 px-6 py-12 text-center text-[#f5f0df] shadow-2xl">
            <h1 className="text-2xl font-bold">Unable to show product</h1>
            <p className="mt-3 text-white/70">{error}</p>
            <Link
              href="/shop"
              className="mt-6 inline-flex rounded-full bg-[#dfbd6b] px-5 py-3 text-sm font-semibold text-[#061810]"
            >
              Return to catalogue
            </Link>
          </div>
        ) : product ? (
          <>
          <section className="mx-auto mt-5 grid max-w-7xl gap-5 rounded-2xl border border-emerald-400/25 bg-[#05291f]/95 p-4 shadow-2xl shadow-black/30 backdrop-blur-md sm:p-6 md:grid-cols-[1.02fr_0.98fr] md:gap-5 lg:gap-7">
            <div>
              <div className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-[#f0f2f1]">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-contain p-5 transition-transform duration-500 group-hover:scale-[1.03] sm:p-10"
                />
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-white/70">
                <span className="h-px w-6 bg-[#dfbd6b]" />
                {product.category} · GoGreen Natural
              </div>
            </div>

            <div className="flex flex-col px-2 py-2 text-[#f5f0df] sm:px-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#dfbd6b]">
                GoGreen Natural
              </p>
              <span className="mt-3 inline-flex w-fit rounded-full border border-[#dfbd6b]/35 bg-[#dfbd6b]/10 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#f3e4a3]">
                {product.category}
              </span>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-[#f5f0df] sm:text-4xl">
                {product.name}
              </h1>

              {product.rating > 0 && (
                <div className="mt-5 flex items-center gap-3">
                  <span aria-label={`${product.rating} out of 5 stars`} className="text-lg tracking-[0.1em] text-[#dfbd6b]">
                    {"★".repeat(Math.max(1, Math.round(product.rating)))}
                  </span>
                  {product.ratingCount > 0 && (
                    <span className="text-xs text-white/65">
                      {product.rating.toFixed(1)} ({product.ratingCount} reviews)
                    </span>
                  )}
                  {product.ratingCount === 0 && (
                    <span className="text-xs text-white/65">
                      {product.rating.toFixed(1)}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="text-3xl font-bold tracking-tight text-[#f3e4a3]">
                  ₹{product.price}
                </span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="text-sm text-white/50 line-through">
                      ₹{product.originalPrice}
                    </span>
                    <span className="rounded-full bg-[#dfbd6b] px-3 py-1 text-[10px] font-bold text-[#173c2c]">
                      Save{" "}
                      {Math.round(
                        ((product.originalPrice - product.price) /
                          product.originalPrice) *
                          100
                      )}
                      %
                    </span>
                  </>
                )}
              </div>

              <p className="mt-4 text-sm leading-6 text-white/75">
                {product.description ||
                  "A natural coir product from GO-GREEN."}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 border-y border-white/10 py-3">
                {["Natural Coir", "Eco-Friendly", "Durable"].map((feature) => (
                  <span
                    key={feature}
                    className="rounded-full border border-[#dfbd6b]/25 bg-[#dfbd6b]/[0.07] px-3 py-1.5 text-[9px] font-medium text-[#f3e4a3]"
                  >
                    {feature}
                  </span>
                ))}
              </div>

              <div className="mt-4 divide-y divide-white/10 text-xs">
                <div className="flex items-center justify-between gap-4 py-2">
                  <span className="text-white/55">Category</span>
                  <span className="text-right text-white/85">
                    {product.category}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-2">
                  <span className="text-white/55">Material</span>
                  <span className="text-right text-white/85">Natural coir</span>
                </div>
                {dimensions && (
                  <div className="flex items-center justify-between gap-4 py-2">
                    <span className="text-white/55">Size</span>
                    <span className="text-right text-white/85">
                      {dimensions}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 py-2">
                  <span className="text-white/55">Availability</span>
                  <span
                    className={
                      product.stock > 0 ? "text-emerald-300" : "text-rose-300"
                    }
                  >
                    {product.stock > 0 ? "In stock" : "Out of stock"}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="flex w-fit items-center rounded-full border border-white/20 bg-[#031f16]/70">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.max(1, current - 1))
                    }
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="rounded-l-full px-4 py-2 text-lg font-bold transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    −
                  </button>
                  <span
                    aria-live="polite" className="min-w-8 text-center text-sm font-semibold"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) =>
                        Math.min(product.stock, current + 1)
                      )
                    }
                    disabled={product.stock <= 0 || quantity >= product.stock}
                    aria-label="Increase quantity"
                    className="rounded-r-full px-4 py-2 text-lg font-bold transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void addToCart()}
                  disabled={product.stock <= 0 || addingToCart}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#dfbd6b] px-5 py-2.5 text-sm font-bold text-[#102218] transition hover:bg-[#f0d483] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                >
                  {addingToCart ? "Adding..." : "🛒 Add to Cart"}
                </button>
                <button
                  type="button"
                  onClick={toggleWishlist}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm transition ${
                    isSaved
                      ? "border-[#dfbd6b] bg-[#dfbd6b]/15 text-[#f3e4a3]"
                      : "border-[#dfbd6b]/60 text-[#f3e4a3] hover:bg-[#dfbd6b]/10"
                  }`}
                >
                  <span aria-hidden="true">{isSaved ? "♥" : "♡"}</span>
                  {isSaved ? "Saved" : "Wishlist"}
                </button>
              </div>

              <p className="mt-3 text-xs text-white/60">
                Subtotal{" "}
                <span className="ml-1 font-semibold text-[#f3e4a3]">
                  ₹{product.price * quantity}
                </span>
              </p>

              {notice && (
                <p
                  role="status"
                  className="mt-2 text-xs font-medium text-[#f3e4a3]"
                >
                  {notice}
                </p>
              )}
            </div>
          </section>
          <section className="mx-auto mt-5 max-w-7xl rounded-2xl border border-emerald-400/20 bg-[#05291f]/95 p-4 text-[#f5f0df] shadow-2xl shadow-black/25 backdrop-blur-md sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">You May Also Like</h2>
              <Link
                href="/shop"
                className="text-xs text-[#f3e4a3] hover:underline"
              >
                View all products →
              </Link>
            </div>
            {relatedProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {relatedProducts.map((relatedProduct) => (
                  <Link
                    key={relatedProduct.id}
                    href={`/shop/${relatedProduct.id}`}
                    className="group overflow-hidden rounded-xl border border-emerald-400/20 bg-[#073626] transition hover:-translate-y-0.5 hover:border-[#dfbd6b]/70"
                  >
                    <div className="relative aspect-[4/3] bg-[#f1f1ed]">
                      <Image
                        src={relatedProduct.image}
                        alt={relatedProduct.name}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 50vw, 20vw"
                        className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <p className="line-clamp-1 text-[10px] text-white/60">
                        {relatedProduct.category}
                      </p>
                      <h3 className="mt-1 line-clamp-2 min-h-9 text-xs font-medium">
                        {relatedProduct.name}
                      </h3>
                      <p className="mt-2 text-sm font-bold text-[#f3e4a3]">
                        ₹{relatedProduct.price}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-6 text-sm text-white/60">
                More products are coming soon.
              </p>
            )}
          </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
