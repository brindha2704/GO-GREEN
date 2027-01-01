
"use client";
import { getCurrentUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  tag: string;
  description: string;
  offer?: string;
};

type CartItem = {
  id: number;
  quantity: number;
};

const categories = [
  "All Products",
  "Doormats",
  "Printed Doormats",
  "Shape Mats",
  "Coir Rolls",
  "Pots",
  "Liners",
  "Garden Mats",
];

const heroImages = [
  "/images/hero/Golden Coconut Palm Canopy.png",
  "/images/products/Watermelon Slice Coir Doormat.png",
  "/images/products/Cheerful Cat Paw Coir Doormat.png",
];

function ProductPhoto({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative aspect-square overflow-hidden bg-[#f1f1ed]">
      {!failed ? (
        <Image
          src={product.image}
          alt={product.name}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-contain p-3 transition duration-500 group-hover:scale-105"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#e8e8d8] to-[#b7c8a7] text-[#315b3c]">
          <span className="text-5xl">✳</span>
          <span className="mt-2 text-xs font-bold tracking-widest">
            GO-GREEN
          </span>
          <span className="mt-1 text-xs">{product.category}</span>
        </div>
      )}

      <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wide text-[#111827] shadow-sm">
        {product.tag}
      </span>

      {product.offer && (
        <span className="absolute bottom-3 left-3 rounded-full bg-rose-100 px-3 py-1.5 text-[9px] font-bold text-rose-700 shadow-sm">
          {product.offer}
        </span>
      )}
    </div>
  );
}

function normalizeCategory(value: string | null | undefined): string {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function productMatchesCategory(product: Product, selected: string): boolean {
  if (selected === "All Products") return true;
  const categoryText = normalizeCategory(product.category);
  const combined = normalizeCategory(
    `${product.category} ${product.name} ${product.description}`
  );

  switch (selected) {
    case "Doormats":
      return /doormat|door mat|coir mat/.test(combined);
    case "Printed Doormats":
      return /doormat|door mat|coir mat/.test(combined) &&
        /print|printed|pattern|design|puppy|dog|cat|elephant|watermelon|home sweet|cottage|paw/.test(combined);
    case "Shape Mats":
      return /shape mat/.test(combined) ||
        (/(round|circular|oval|square|watermelon)/.test(combined) &&
          /mat/.test(combined));
    case "Coir Rolls":
      return /coir roll|coir linear|linear|roll|matting/.test(combined);
    case "Pots":
      return /pot|planter/.test(combined) && !/liner/.test(combined);
    case "Liners":
      return /liner/.test(combined);
    case "Garden Mats":
      return /garden/.test(combined) && /mat|doormat/.test(combined);
    default:
      return categoryText === normalizeCategory(selected) ||
        categoryText.includes(normalizeCategory(selected));
  }
}

export default function ShopPage() {
  const [category, setCategory] = useState("All Products");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderCount, setOrderCount] = useState(0);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [heroImage, setHeroImage] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const router = useRouter();
  // Load active products from the Supabase-backed shop API.
  useEffect(() => {
    let cancelled = false;
    async function loadProducts() {
      try {
        setProductsLoading(true);
        setProductsError("");
        const response = await fetch("/api/products");
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load products.");
        const loadedProducts: Product[] = (result.products ?? []).map((item: {
          id: string | number; name: string; category: string;
          price: string | number; original_price: string | number | null;
          image: string | null; description: string | null; offer?: string | null;
        }) => ({
          id: Number(item.id), name: item.name, category: item.category,
          price: Number(item.price),
          originalPrice: Number(item.original_price ?? item.price),
          image: item.image || "/images/logo.png.jpeg",
          tag: "GO GREEN", description: item.description ?? "",
          offer: item.offer ?? undefined,
        }));
        if (!cancelled) setProducts(loadedProducts);
      } catch (error) {
        if (!cancelled) setProductsError(error instanceof Error ? error.message : "Unable to load products.");
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    }
    void loadProducts();
    return () => { cancelled = true; };
  }, []);

  // Keep the three hero images changing automatically.
  useEffect(() => {
    const interval = setInterval(() => {
      setHeroImage((current) => (current + 1) % heroImages.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Load the local cart and wishlist, then prefer the authenticated user's Supabase cart.
  useEffect(() => {
    let cancelled = false;

    async function loadSavedData() {
      try {
        const savedCart = localStorage.getItem("go-green-cart");
        const savedWishlist = localStorage.getItem("go-green-wishlist");

        if (savedCart) {
          const parsed: unknown = JSON.parse(savedCart);
          if (
            Array.isArray(parsed) &&
            parsed.every(
              (item) => item && typeof item.id === "number" &&
                typeof item.quantity === "number" && item.quantity > 0
            )
          ) {
            if (!cancelled) setCart(parsed);
          }
        }

        if (savedWishlist) {
          const parsed: unknown = JSON.parse(savedWishlist);
          if (Array.isArray(parsed) && parsed.every((id) => typeof id === "number")) {
            if (!cancelled) setWishlist(parsed);
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          const response = await fetch("/api/cart", {
            headers: { Authorization: `Bearer ${session.access_token}` },
            cache: "no-store",
          });
          const result = await response.json();
          if (response.ok && Array.isArray(result.cart) && !cancelled) {
            const databaseCart: CartItem[] = result.cart
              .filter((row: { product_id?: string | number; quantity?: number }) =>
                row.product_id !== undefined && Number.isFinite(Number(row.product_id)) &&
                Number.isInteger(Number(row.quantity)) && Number(row.quantity) > 0
              )
              .map((row: { product_id: string | number; quantity: number }) => ({
                id: Number(row.product_id), quantity: Number(row.quantity),
              }));
            setCart(databaseCart);
          } else if (!response.ok) {
            console.error("Load Supabase cart failed:", result.error);
          }
        }
      } catch (error) {
        console.error("Load saved cart failed:", error);
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void loadSavedData();
    return () => { cancelled = true; };
  }, []);

  // After login/register, add the product the customer selected before signing in.
  useEffect(() => {
    if (!ready) return;

    let cancelled = false;

    async function addPendingProductAfterLogin() {
      const user = await getCurrentUser();
      if (!user || cancelled) return;

      // Wait until the API has finished loading products before validating
      // the product selected before login.
      if (productsLoading) return;

      const pendingProductId = localStorage.getItem(
        "go-green-pending-cart-product"
      );
      if (!pendingProductId) return;

      const id = Number(pendingProductId);
      if (!Number.isFinite(id) || !products.some((product) => product.id === id)) {
        localStorage.removeItem("go-green-pending-cart-product");
        localStorage.removeItem("go-green-pending-cart-quantity");
        return;
      }
      const savedQuantity = Number(
        localStorage.getItem("go-green-pending-cart-quantity") ?? "1"
      );
      const quantity =
        Number.isSafeInteger(savedQuantity) && savedQuantity > 0
          ? savedQuantity
          : 1;

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ product_id: id, quantity }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save cart item.");

      setCart((current) => {
        const existing = current.find((item) => item.id === id);
        if (existing) {
          return current.map((item) => item.id === id ? { ...item, quantity: item.quantity + quantity } : item);
        }
        return [...current, { id, quantity }];
      });

      localStorage.removeItem("go-green-pending-cart-product");
      localStorage.removeItem("go-green-pending-cart-quantity");
      setNotice("Product added to cart");
    }

    void addPendingProductAfterLogin();

    return () => {
      cancelled = true;
    };
  }, [ready, products, productsLoading]);

  // Keep the orders badge in sync with the signed-in customer's orders.
  useEffect(() => {
    let active = true;

    async function loadOrders(userId?: string | null) {
      try {
        let currentUserId = userId;

        if (currentUserId === undefined) {
          const {
            data: { session },
            error: sessionError,
          } = await supabase.auth.getSession();

          if (sessionError) throw sessionError;
          currentUserId = session?.user.id ?? null;
        }

        if (!currentUserId) {
          if (active) setOrderCount(0);
          return;
        }

        const { count, error } = await supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("user_id", currentUserId);

        if (error) throw error;
        if (active) setOrderCount(count ?? 0);
      } catch (error) {
        console.error("Could not load the orders badge count:", error);
      }
    }

    const refreshOrders = () => {
      void loadOrders();
    };

    void loadOrders();
    window.addEventListener("focus", refreshOrders);
    window.addEventListener("storage", refreshOrders);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadOrders(session?.user.id ?? null);
    });

    return () => {
      active = false;
      window.removeEventListener("focus", refreshOrders);
      window.removeEventListener("storage", refreshOrders);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    localStorage.setItem("go-green-cart", JSON.stringify(cart));
    localStorage.setItem("go-green-wishlist", JSON.stringify(wishlist));
  }, [cart, wishlist, ready]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = productMatchesCategory(product, category);

      const matchesSearch =
        `${product.name} ${product.category} ${product.description}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());

      const matchesWishlist =
        !wishlistOnly || wishlist.includes(product.id);

      return matchesCategory && matchesSearch && matchesWishlist;
    });
  }, [products, category, search, wishlist, wishlistOnly]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const cartItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.id);
      return product ? { ...product, quantity: item.quantity } : null;
    })
    .filter((item) => item !== null);

  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  async function addToCart(id: number) {
    try {
      const user = await getCurrentUser();

      if (!user) {
        localStorage.setItem("go-green-pending-cart-product", String(id));
        localStorage.setItem("go-green-pending-cart-quantity", "1");
        router.push("/login?next=shop");
        return;
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        router.push("/login?next=shop");
        return;
      }

      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ product_id: id, quantity: 1 }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save cart item.");

      setCart((current) => {
        const existing = current.find((item) => item.id === id);
        if (existing) {
          return current.map((item) => item.id === id ? { ...item, quantity: item.quantity + 1 } : item);
        }
        return [...current, { id, quantity: 1 }];
      });
      setNotice("Product saved to cart");
    } catch (error) {
      console.error("Add to cart error:", error);
      setNotice(error instanceof Error ? error.message : "Unable to add product to cart.");
    }
  }

  async function changeQuantity(id: number, change: number) {
    const currentItem = cart.find((item) => item.id === id);
    if (!currentItem) return;
    const nextQuantity = currentItem.quantity + change;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in again.");

      const response = nextQuantity <= 0
        ? await fetch("/api/cart", {
            method: "DELETE",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ product_id: id }),
          })
        : await fetch("/api/cart", {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ product_id: id, quantity: nextQuantity }),
          });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update cart.");

      setCart((current) => current
        .map((item) => item.id === id ? { ...item, quantity: nextQuantity } : item)
        .filter((item) => item.quantity > 0));
    } catch (error) {
      console.error("Update cart error:", error);
      setNotice(error instanceof Error ? error.message : "Unable to update cart.");
    }
  }

  async function removeFromCart(id: number) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in again.");
      const response = await fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ product_id: id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to remove cart item.");
      setCart((current) => current.filter((item) => item.id !== id));
      setNotice("Product removed from cart");
    } catch (error) {
      console.error("Remove cart item error:", error);
      setNotice(error instanceof Error ? error.message : "Unable to remove cart item.");
    }
  }

  function toggleWishlist(id: number) {
    const saved = wishlist.includes(id);

    setWishlist((current) =>
      saved ? current.filter((item) => item !== id) : [...current, id]
    );

    setNotice(saved ? "Removed from wishlist" : "Added to wishlist");
  }

  return (
    <main className="relative isolate min-h-screen overflow-x-hidden bg-[#03150e] text-[#f5f0df]">
      {/* Full-page coconut palm background remains unchanged */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <Image
          src="/images/hero/Golden Coconut Palm Canopy.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#03150e]/65" />
      </div>

      {/* Gold offer announcement bar */}
      <div className="w-full overflow-hidden border-b border-[#dfbd6b]/40 bg-[#dfbd6b] py-2">
        <p className="whitespace-nowrap text-center text-[9px] font-semibold uppercase tracking-[0.18em] text-[#061810] sm:text-[10px]">
          Special Offers on Natural Coir Products · Eco-Friendly Living · Shop GoGreen Today
        </p>
      </div>

      {/* Navigation with My Account link */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#03150e]/90 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Image
              src="/images/logo.png.jpeg"
              alt="GoGreen logo"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
            />
            <span className="text-base font-bold text-[#e4c56e] sm:text-lg">
              GoGreen
            </span>
          </Link>

          <div className="hidden items-center gap-5 text-xs text-white/85 lg:flex">
            <Link href="/" className="hover:text-[#e4c56e]">Home</Link>
            <Link href="/about" className="hover:text-[#e4c56e]">About</Link>
            <Link href="/facilities" className="hover:text-[#e4c56e]">Facilities</Link>
            <Link href="/shop" className="text-[#e4c56e]">Shop</Link>
            <Link href="/contact" className="hover:text-[#e4c56e]">Contact</Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setWishlistOnly((current) => !current);
                setCategory("All Products");
              }}
              className="rounded-full border border-white/20 px-3 py-2 text-xs transition hover:border-[#e4c56e]"
              aria-label="Toggle wishlist"
            >
              {wishlistOnly ? "♥" : "♡"} {wishlist.length}
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="rounded-full bg-[#e4c56e] px-3 py-2 text-xs font-bold text-[#172315] transition hover:bg-[#f1d98b]"
            >
              Cart ({cartCount})
            </button>

            <Link
              href="/orders"
              aria-label={`My Orders, ${orderCount} orders`}
              className="inline-flex items-center gap-2 rounded-full border border-[#dfbd6b]/50 px-3 py-2 text-xs font-semibold text-[#e4c56e] transition hover:bg-[#e4c56e] hover:text-[#061810]"
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 8h14l1 13H4L5 8Z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              My Orders ({orderCount})
            </Link>

            <Link
              href="/account"
              aria-label="My Account"
              title="My Account"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e4c56e] text-[#e4c56e] transition hover:bg-[#e4c56e] hover:text-[#061810]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
              </svg>
            </Link>

            <Link
              href="/contact"
              className="hidden rounded-full border border-[#e4c56e] px-4 py-2.5 text-xs font-semibold text-[#e4c56e] transition hover:bg-[#e4c56e] hover:text-[#061810] sm:block"
            >
              Contact Us
            </Link>
          </div>
        </nav>

        <nav className="flex gap-5 overflow-x-auto border-t border-white/10 px-4 py-2.5 text-xs md:hidden">
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/facilities">Facilities</Link>
          <Link href="/shop" className="text-[#e4c56e]">Shop</Link>
          <Link href="/contact">Contact</Link>
          <Link
            href="/account"
            aria-label="My Account"
            title="My Account"
            className="inline-flex items-center gap-2 text-[#e4c56e]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            </svg>
            My Account
          </Link>
        </nav>
      </header>

      {/* Organic Garden Mulch slideshow: unchanged */}
      <section className="relative mx-4 mt-6 overflow-hidden rounded-2xl border border-[#dfbd6b]/30 sm:mx-auto sm:max-w-7xl">
        <div className="absolute inset-0">
          {heroImages.map((image, index) => (
            <Image
              key={image}
              src={image}
              alt=""
              fill
              priority={index === 0}
              sizes="100vw"
              className={`object-cover transition-opacity duration-1000 ${
                heroImage === index ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          <div className="absolute inset-0 bg-gradient-to-r from-[#03150e]/95 via-[#03150e]/75 to-[#03150e]/20" />
        </div>

        <div className="relative z-10 flex min-h-[280px] items-center px-6 py-12 sm:min-h-[380px] sm:px-12 sm:py-16">
          <div className="max-w-xl">
            <span className="rounded-full bg-[#dfbd6b] px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-[#061810]">
              Premium Coir
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-6xl">
              Organic
              <span className="block text-[#dfbd6b]">Garden Mulch</span>
            </h1>

            <p className="mt-4 max-w-md text-xs leading-6 text-white/85 sm:text-sm">
              Discover natural coconut coir products for your home, garden,
              and everyday needs.
            </p>

            <button
              onClick={() =>
                document.getElementById("shop-products")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
              className="mt-6 rounded-full bg-[#dfbd6b] px-6 py-3 text-xs font-bold text-[#061810] transition hover:bg-[#f1d98b]"
            >
              Shop Now →
            </button>

            <div className="mt-6 flex items-center gap-2">
              {heroImages.map((image, index) => (
                <button
                  key={image}
                  onClick={() => setHeroImage(index)}
                  aria-label={`Show hero image ${index + 1}`}
                  aria-pressed={heroImage === index}
                  className={`h-1.5 rounded-full transition-all ${
                    heroImage === index
                      ? "w-8 bg-[#dfbd6b]"
                      : "w-3 bg-white/60"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Special offers banner */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="rounded-xl border border-[#e4c56e]/50 bg-gradient-to-r from-[#e4c56e] via-[#f4dfa0] to-[#e4c56e] p-5 text-[#172315] sm:flex sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em]">
              Limited-time offers
            </p>
            <h2 className="mt-2 text-xl font-bold sm:text-2xl">
              Special Deals on Selected Mats
            </h2>
            <p className="mt-1 text-xs">
              Save on our Watermelon, Cat, and Coconut Tree inspired mats.
            </p>
          </div>

          <button
            onClick={() =>
              document.getElementById("shop-products")?.scrollIntoView({
                behavior: "smooth",
              })
            }
            className="mt-4 rounded-full bg-[#061810] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#173c27] sm:mt-0"
          >
            View Offers →
          </button>
        </div>
      </section>

      {/* Product catalogue */}
      <section
        id="shop-products"
        className="mx-auto my-8 max-w-7xl bg-transparent px-4 py-10 text-[#f5f0df] sm:px-8 sm:py-14"
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/65">
              Explore GoGreen
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              {wishlistOnly ? "My Wishlist" : "Our Catalogue"}
            </h2>
            <p className="mt-2 text-xs text-white/65 sm:text-sm">
              Showing {filteredProducts.length} products
            </p>
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="w-full rounded-full border border-white/20 bg-[#082b20] px-5 py-3 text-sm text-[#f5f0df] outline-none placeholder:text-white/50 focus:border-[#dfbd6b] sm:max-w-xs"
          />
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`shrink-0 rounded-full border px-5 py-2.5 text-xs transition ${
                category === item
                  ? "border-[#dfbd6b] bg-[#dfbd6b] font-semibold text-[#061810]"
                  : "border-white/20 bg-[#0a3828] text-[#f5f0df] hover:border-[#dfbd6b]"
              }`}
            >
              {item}
            </button>
          ))}

          {wishlistOnly && (
            <button
              onClick={() => setWishlistOnly(false)}
              className="shrink-0 px-3 text-xs text-white/70 underline"
            >
              Show all
            </button>
          )}
        </div>

        {productsLoading ? (
          <p className="mt-8 text-center text-white/70">Loading products...</p>
        ) : productsError ? (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 px-5 py-8 text-center">
            <p className="text-red-700">{productsError}</p>
            <button onClick={() => window.location.reload()} className="mt-4 rounded-full bg-[#111827] px-5 py-3 text-xs font-bold text-white">Try Again</button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const cartItem = cart.find((item) => item.id === product.id);
              const saved = wishlist.includes(product.id);
              const discount =
                product.originalPrice > 0
                  ? Math.max(
                      0,
                      Math.round(
                        ((product.originalPrice - product.price) /
                          product.originalPrice) *
                          100
                      )
                    )
                  : 0;

              return (
                <article
                  key={product.id}
                  className="group relative overflow-hidden rounded-xl border border-emerald-500/35 bg-[#073626] text-[#f5f0df] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#dfbd6b] hover:shadow-lg"
                >
                  <Link
                    href={`/shop/${product.id}`}
                    aria-label={`View ${product.name}`}
                    className="absolute inset-0 z-10 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfbd6b]"
                  />
                  <div className="relative">
                    <ProductPhoto product={product} />

                    <button
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={
                        saved ? "Remove from wishlist" : "Add to wishlist"
                      }
                      aria-pressed={saved}
                      className={`absolute right-2 top-2 z-20 flex h-9 w-9 items-center justify-center rounded-full text-xl transition ${
                        saved
                          ? "bg-[#e4c56e] text-[#172315]"
                          : "bg-[#03150e]/90 text-white hover:bg-[#e4c56e] hover:text-[#172315]"
                      }`}
                    >
                      {saved ? "♥" : "♡"}
                    </button>
                  </div>

                  <div className="pointer-events-none relative p-3 sm:p-4">
                    <p className="text-[9px] uppercase tracking-wider text-white/65">
                      {product.category}
                    </p>
                    <h3 className="mt-2 min-h-10 text-sm font-semibold leading-5">
                      {product.name}
                    </h3>
                    <p className="mt-1 min-h-10 text-xs leading-5 text-white/65">
                      {product.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#f3e4a3]">
                        ₹{product.price}
                      </span>
                      <span className="text-xs text-[#94a3b8] line-through">
                        ₹{product.originalPrice}
                      </span>
                      {discount > 0 && (
                        <span className="rounded bg-rose-100 px-1.5 py-1 text-[9px] font-bold text-rose-700">
                          {discount}% OFF
                        </span>
                      )}
                    </div>

                    {cartItem && (
                      <p className="mt-2 text-[10px] text-white/65">
                        In cart: {cartItem.quantity}
                      </p>
                    )}

                    <button
                      onClick={() => addToCart(product.id)}
                      className="pointer-events-auto relative z-20 mt-4 w-full rounded-lg border border-[#dfbd6b]/60 bg-[#0a2d21] px-3 py-3 text-xs font-semibold text-[#f5f0df] transition hover:bg-[#dfbd6b] hover:text-[#061810]"
                    >
                      {cartItem ? "Add Another" : "Add to Cart"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-white/15 bg-[#082b20] px-5 py-14 text-center">
            <h3 className="font-semibold">No products found</h3>
            <p className="mt-2 text-sm text-white/65">
              Try another search or category.
            </p>
            <button
              onClick={() => {
                setCategory("All Products");
                setSearch("");
                setWishlistOnly(false);
              }}
              className="mt-5 rounded-full bg-[#dfbd6b] px-5 py-3 text-xs font-bold text-[#061810]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#03150e]/80 px-5 py-7 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-center text-xs text-white/65 sm:flex-row">
          <Link href="/" className="font-bold tracking-widest text-[#e4c56e]">
            GO-GREEN
          </Link>
          <p>Natural coir products, inspired by nature.</p>
          <p>© GoGreen. All rights reserved.</p>
        </div>
      </footer>

      {/* Cart drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70"
        onClick={() => setCartOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#03150e] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <h2 className="text-xl font-semibold">Your Cart</h2>
                <p className="mt-1 text-xs text-white/60">
                  {cartCount} item(s)
                </p>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="rounded-full border border-white/20 px-4 py-2 text-xs hover:border-[#e4c56e]"
              >
                Close
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {cartItems.length === 0 ? (
                <div className="py-14 text-center">
                  <p className="font-semibold">Your cart is empty</p>
                  <p className="mt-2 text-sm text-white/60">
                    Add products to see them here.
                  </p>
                  <button
                    onClick={() => setCartOpen(false)}
                    className="mt-5 rounded-full bg-[#dfbd6b] px-5 py-3 text-xs font-bold text-[#061810]"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 border-b border-white/10 pb-4"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-contain p-1"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold">{item.name}</h3>
                      <p className="mt-1 text-sm text-[#e4c56e]">
                        ₹{item.price} each
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 rounded-full border border-white/20 px-3 py-1">
                          <button
                            onClick={() => changeQuantity(item.id, -1)}
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            −
                          </button>
                          <span className="text-xs">{item.quantity}</span>
                          <button
                            onClick={() => changeQuantity(item.id, 1)}
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            +
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-xs text-white/60 underline hover:text-[#e4c56e]"
                        >
                          Remove
                        </button>
                      </div>

                      <p className="mt-2 text-right text-xs text-white/70">
                        Total: ₹{item.price * item.quantity}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-white/10 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/75">Subtotal</span>
                  <span className="text-2xl font-bold text-[#e4c56e]">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="mt-2 text-xs text-white/55">
                  Delivery charges are not included.
                </p>
                <button
                  onClick={async () => {
                    setCartOpen(false);
                    const user = await getCurrentUser();

                    if (!user) {
                      router.push("/login?next=payment");
                      return;
                    }

                    router.push("/payment");
                  }}
                  className="mt-5 w-full rounded-full bg-[#e4c56e] px-5 py-3.5 text-sm font-bold text-[#172315] transition hover:bg-[#f1d98b]"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Notification */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-4 rounded-lg border border-[#e4c56e]/30 bg-[#0a2116] px-5 py-3 text-xs shadow-xl"
        >
          <span>{notice}</span>
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="text-lg text-[#e4c56e]"
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
