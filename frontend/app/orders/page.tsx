"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string | number;
  name: string;
  price: number;
  image: string;
};

type OrderItem = {
  id?: string | number;
  product_id?: string | number;
  productId?: string | number;
  name?: string;
  productName?: string;
  product_name?: string;
  title?: string;
  image?: string;
  imageUrl?: string;
  image_url?: string;
  price?: number | string;
  unitPrice?: number | string;
  unit_price?: number | string;
  quantity?: number | string;
};

type Order = {
  id?: string | number;
  orderId?: string | number;
  date?: string;
  orderDate?: string;
  status?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  items?: OrderItem[];
  products?: OrderItem[];
  total?: number | string;
  totalAmount?: number | string;
};

const products: Product[] = [
  {
    id: 1,
    name: "Traditional Coir Mat",
    price: 249,
    image: "/images/products/image(20261020-061005).png",
  },
  {
    id: 2,
    name: "Natural Coir Bowl Liners",
    price: 179,
    image: "/images/products/Five Natural Coir Bowl Liners.png",
  },
  {
    id: 3,
    name: "Coir Roll Matting",
    price: 399,
    image: "/images/products/Rolled Natural Coir Fiber Mat.png",
  },
  {
    id: 4,
    name: "Home Sweet Home Doormat",
    price: 299,
    image: "/images/products/Home Sweet Home Coir Doormat.png",
  },
  {
    id: 5,
    name: "Round Shape Mat",
    price: 279,
    image: "/images/products/image(20261020-061211).png",
  },
  {
    id: 6,
    name: "Natural Coir Plant Pot",
    price: 199,
    image: "/images/products/Natural Coir Fiber Plant Pot.png",
  },
  {
    id: 7,
    name: "Cottage Garden Doormat",
    price: 329,
    image: "/images/products/House-Shaped Cottage Garden Doormat.png",
  },
  {
    id: 8,
    name: "Watermelon Shape Mat",
    price: 279,
    image: "/images/products/Watermelon Slice Coir Doormat.png",
  },
  {
    id: 9,
    name: "Elephant Coir Doormat",
    price: 329,
    image: "/images/products/Elephant Coir Doormat with Ornate Saddle.png",
  },
  {
    id: 10,
    name: "Cheerful Puppy Doormat",
    price: 299,
    image: "/images/products/Cheerful Puppy Coir Doormat.png",
  },
  {
    id: 11,
    name: "Coir Hanger",
    price: 279,
    image: "/images/products/Hanging Coconut Coir Planter Cluster.png",
  },
  {
    id: 12,
    name: "Cheerful Cat Doormat",
    price: 249,
    image: "/images/products/Cheerful Cat Paw Coir Doormat.png",
  },
];

function amount(value: number | string | undefined): number {
  if (value === null || value === undefined) return 0;

  const cleaned = String(value).replace(/[₹,\s]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function price(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

function normalizeProductName(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function findProduct(
  item: OrderItem,
  catalog: Product[]
): Product | undefined {
  // Do not use item.id here: it is often the order_items row ID,
  // not the ID of the product itself.
  const productId = item.productId ?? item.product_id;

  if (productId !== undefined && productId !== null) {
    const match = catalog.find(
      (product) => String(product.id) === String(productId)
    );
    if (match) return match;
  }

  const productName = normalizeProductName(
    item.name ?? item.productName ?? item.product_name ?? item.title
  );

  if (!productName) return undefined;

  const exactMatch = catalog.find(
    (product) => normalizeProductName(product.name) === productName
  );
  if (exactMatch) return exactMatch;

  // Allow common naming differences such as "Round Coir Mat" vs "Round Shape Mat".
  return catalog.find((product) => {
    const candidate = normalizeProductName(product.name);
    return (
      candidate.includes(productName) ||
      productName.includes(candidate) ||
      (productName.includes("round") &&
        productName.includes("coir") &&
        candidate.includes("round") &&
        candidate.includes("mat"))
    );
  });
}

function normalizeApiProduct(value: Record<string, unknown>): Product | null {
  const id = value.id;
  const name = value.name ?? value.product_name ?? value.title;
  const image =
    value.image ??
    value.image_url ??
    value.imageUrl ??
    value.product_image ??
    value.product_image_url ??
    value.thumbnail ??
    value.thumbnail_url;

  if (
    (typeof id !== "string" && typeof id !== "number") ||
    typeof name !== "string" ||
    typeof image !== "string" ||
    !image.trim()
  ) {
    return null;
  }

  return {
    id,
    name,
    price: amount(value.price as number | string | undefined),
    image: image.trim(),
  };
}

function shippingDate(orderDate: string | undefined, daysToAdd: number): string {
  if (!orderDate) return "Not available";

  const date = new Date(orderDate);
  if (Number.isNaN(date.getTime())) return "Not available";

  date.setDate(date.getDate() + daysToAdd);
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function paymentLabel(order: Order): string {
  const method = (order.paymentMethod ?? "").toLowerCase();
  const status = (order.paymentStatus ?? "").toLowerCase();

  if (
    status === "paid" ||
    status === "completed" ||
    status === "success" ||
    status === "successful"
  ) {
    return "Paid";
  }

  if (
    method === "cod" ||
    method.includes("cash on delivery") ||
    method.includes("cash on deliver")
  ) {
    return "COD";
  }

  return order.paymentStatus || "Payment Pending";
}

function getCachedOrders(): Order[] {
  try {
    const savedOrders: unknown = JSON.parse(
      localStorage.getItem("go-green-orders") || "[]"
    );

    if (!Array.isArray(savedOrders)) return [];

    return savedOrders.filter((value): value is Order => {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return false;
      }

      const order = value as Record<string, unknown>;
      const id = order.orderId ?? order.id;
      const items = order.items ?? order.products ?? [];

      return (
        (typeof id === "string" || typeof id === "number") &&
        Array.isArray(items) &&
        items.every((item) => item && typeof item === "object" && !Array.isArray(item))
      );
    });
  } catch (error) {
    console.error("Could not read locally saved orders:", error);
    return [];
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [catalog, setCatalog] = useState<Product[]>(products);
  const [loadError, setLoadError] = useState("");
  const [debugInfo, setDebugInfo] = useState("");
  const router = useRouter();

  useEffect(() => {
    let isActive = true;

    async function loadOrders() {
      try {
        if (isActive) setLoadError("");
        // Prefer the authenticated Supabase user ID because orders.user_id
        // stores the Supabase UUID. Fall back to the existing app auth helper.
        const { data: authData, error: authError } = await supabase.auth.getUser();
        const appUser = await getCurrentUser();
        const userId = authData.user?.id ?? appUser?.id;

        if (!userId) {
          if (isActive) setOrders([]);
          router.replace("/login");
          return;
        }

        if (authError && !appUser?.id) {
          throw authError;
        }

        console.info("[My Orders] Supabase auth user:", authData.user?.id ?? "none");
        console.info("[My Orders] App auth user:", appUser?.id ?? "none");
        console.info("[My Orders] Querying orders for user ID:", userId);
        if (isActive) setDebugInfo(`Signed-in user ID: ${userId}`);

        // Only fetch orders belonging to the signed-in customer.
        const { data: orderRows, error: ordersError } = await supabase
          .from("orders")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (ordersError) throw ordersError;

        console.info("[My Orders] Orders returned:", orderRows?.length ?? 0);
        if (isActive) setDebugInfo(`Signed-in user ID: ${userId} · Orders returned: ${orderRows?.length ?? 0}`);

        const dbOrders = orderRows ?? [];
        if (dbOrders.length === 0) {
          const cachedOrders = getCachedOrders();
          if (isActive) {
            setOrders(cachedOrders);
            setDebugInfo(
              `Signed-in user ID: ${userId} · Orders returned: 0 · Showing ${cachedOrders.length} locally saved orders`
            );
          }
          return;
        }

        const orderIds = dbOrders.map((order) => String(order.id));

        const { data: itemRows, error: itemsError } = await supabase
          .from("order_items")
          .select("*")
          .in("order_id", orderIds);

        if (itemsError) throw itemsError;

        const items = itemRows ?? [];
        const productIds = [...new Set(
          items
            .map((item) => item.product_id)
            .filter((id) => id !== null && id !== undefined)
            .map(String)
        )];

        let apiProducts: Product[] = [];
        if (productIds.length > 0) {
          const { data: productRows, error: productsError } = await supabase
            .from("products")
            .select("*")
            .in("id", productIds);

          if (productsError) {
            console.warn("Could not load product images from Supabase:", productsError.message);
          } else {
            apiProducts = (productRows ?? [])
              .map((row) => normalizeApiProduct(row as Record<string, unknown>))
              .filter((product): product is Product => product !== null);
          }
        }

        // Keep local image fallbacks for products whose database image is missing.
        const mergedCatalog = [
          ...apiProducts,
          ...products.filter(
            (fallback) => !apiProducts.some(
              (product) => String(product.id) === String(fallback.id) ||
                normalizeProductName(product.name) === normalizeProductName(fallback.name)
            )
          ),
        ];

        if (isActive) setCatalog(mergedCatalog);

        // Fetch payment statuses when available; order rows remain usable if no payment row exists.
        const { data: paymentRows, error: paymentsError } = await supabase
          .from("order_payments")
          .select("order_id, payment_status, payment_method")
          .in("order_id", orderIds);

        if (paymentsError) {
          console.warn("Could not load order payment details:", paymentsError.message);
        }

        const normalizedOrders: Order[] = dbOrders.map((order) => {
          const relatedItems = items
            .filter((item) => String(item.order_id) === String(order.id))
            .map((item) => {
              const product = mergedCatalog.find(
                (candidate) => String(candidate.id) === String(item.product_id)
              );
              const dbImage = product?.image ?? null;

              return {
                id: item.id,
                product_id: item.product_id,
                product_name: item.product_name ?? product?.name ?? "Product",
                name: item.product_name ?? product?.name ?? "Product",
                image: dbImage ?? undefined,
                image_url: dbImage ?? undefined,
                quantity: item.quantity,
                unit_price: item.unit_price,
                price: item.unit_price,
              };
            });

          const payment = (paymentRows ?? []).find(
            (row) => String(row.order_id) === String(order.id)
          );

          return {
            id: order.id,
            orderId: order.id,
            date: order.created_at,
            orderDate: order.created_at,
            status: order.order_status ?? order.status ?? "pending",
            paymentMethod: payment?.payment_method ?? order.payment_method ?? "Not available",
            paymentStatus: payment?.payment_status ?? order.payment_status ?? "Payment Pending",
            items: relatedItems,
            total: order.total_amount ?? 0,
            totalAmount: order.total_amount ?? 0,
          };
        });

        if (isActive) setOrders(normalizedOrders);
      } catch (error) {
        console.error("Could not load orders from Supabase:", error);
        if (isActive) {
          setOrders([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : typeof error === "object" && error !== null && "message" in error
                ? String((error as { message: unknown }).message)
                : "Unable to load orders. Check your Supabase access policies and browser console."
          );
        }
      }
    }

    void loadOrders();

    return () => {
      isActive = false;
    };
  }, [router]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03150e] text-[#f5f0df]">
      {/* Background image */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/images/hero/Golden Coconut Palm Canopy.png"
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[#031810]/80" />
      </div>

      {/* Page content */}
      <div className="relative z-10 mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-8">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-xs tracking-[0.35em] text-[#dfbd6b]">
              GO-GREEN
            </p>
            <h1 className="gold-text text-3xl font-black sm:text-5xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-gray-300">
              View your products, order totals, and payment details.
            </p>
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center justify-center rounded-full border border-[#d9c279]/70 bg-[#0e2e25]/70 px-5 py-3 text-sm font-semibold text-[#f4e9bb] shadow-[0_0_0_1px_rgba(217,194,121,0.15)] transition hover:-translate-y-0.5 hover:bg-[#d9c279] hover:text-[#061810]"
          >
            Continue Shopping
          </Link>
        </header>

        {loadError ? (
          <section className="rounded-2xl border border-red-400/40 bg-[#0b2419]/95 px-6 py-10 text-center">
            <h2 className="text-xl font-semibold text-red-200">Unable to Load Orders</h2>
            <p className="mx-auto mt-3 max-w-2xl break-words text-sm text-gray-200">{loadError}</p>
            <p className="mt-3 text-sm text-gray-400">Your orders may still be saved in Supabase. Check the browser console and the Row Level Security policies for orders, order_items, and products.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-[#dfbd6b] px-6 py-3 font-semibold text-[#061810] hover:bg-[#edd38e]"
            >
              Try Again
            </button>
          </section>
        ) : orders.length === 0 ? (
          <section className="rounded-2xl border border-white/15 bg-[#0b2419]/95 px-6 py-16 text-center">
            <h2 className="text-2xl font-semibold">No Orders Yet</h2>
            <p className="mt-3 text-sm text-gray-300">
              Your orders will appear here after checkout.
            </p>
            {debugInfo ? (
              <p className="mx-auto mt-4 max-w-full break-all text-xs text-gray-500">
                Debug: {debugInfo}
              </p>
            ) : null}
            <Link
              href="/shop"
              className="mt-7 inline-flex rounded-full bg-[#dfbd6b] px-7 py-3 font-semibold text-[#061810] hover:bg-[#edd38e]"
            >
              Explore Products
            </Link>
          </section>
        ) : (
          <div className="space-y-6">
            {orders.map((order, index) => {
              const orderId =
                order.orderId ?? order.id ?? `ORDER-${index + 1}`;

              const items = order.items ?? order.products ?? [];

              const resolvedItems = items.map((item) => {
                const product = findProduct(item, catalog);
                const quantity = Math.max(1, amount(item.quantity) || 1);

                const itemName =
                  item.name ??
                  item.productName ??
                  item.product_name ??
                  item.title ??
                  product?.name ??
                  "Product";

                const itemImage =
                  (typeof item.image === "string" && item.image.trim()) ||
                  (typeof item.imageUrl === "string" && item.imageUrl.trim()) ||
                  (typeof item.image_url === "string" && item.image_url.trim()) ||
                  product?.image;

                const itemPrice =
                  item.price != null && item.price !== ""
                    ? amount(item.price)
                    : item.unitPrice != null && item.unitPrice !== ""
                      ? amount(item.unitPrice)
                      : item.unit_price != null && item.unit_price !== ""
                        ? amount(item.unit_price)
                        : product?.price ?? 0;

                return {
                  key: String(item.id ?? item.productId ?? item.product_id ?? itemName),
                  name: itemName,
                  image: itemImage,
                  quantity,
                  price: itemPrice,
                };
              });

              const calculatedTotal = resolvedItems.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
              );

              const total =
                order.total !== undefined
                  ? amount(order.total)
                  : order.totalAmount !== undefined
                    ? amount(order.totalAmount)
                    : calculatedTotal;

              const payment = paymentLabel(order);
              const paid = payment.toLowerCase() === "paid";
              const cod = payment === "COD";

              return (
                <section
                  key={String(orderId)}
                  className="order-shell overflow-hidden rounded-[28px] p-5 backdrop-blur-sm sm:p-7"
                >
                  {/* Order heading */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-gray-400">
                        Order ID
                      </p>
                      <h2 className="mt-2 text-xl font-bold text-[#f3e4a3]">
                        #{orderId}
                      </h2>
                      <p className="mt-2 text-sm text-gray-300">
                        Order Date:{" "}
                        {order.orderDate ?? order.date ?? "Not available"}
                      </p>
                      <p className="mt-2 text-sm text-gray-300">
                        Shipping Date:{" "}
                        {shippingDate(order.orderDate ?? order.date, 2)}
                      </p>
                      <p className="mt-2 text-sm text-gray-300">
                        Expected Delivery Date:{" "}
                        {shippingDate(order.orderDate ?? order.date, 5)}
                      </p>
                    </div>

                    <span className="rounded-full border border-[#f4e09a]/60 bg-[#f4e09a] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#3b2a10]">
                      {order.status || "Order Placed"}
                    </span>
                  </div>

                  {/* Products */}
                  {resolvedItems.length === 0 ? (
                    <p className="py-6 text-sm text-gray-300">
                      Product details are not available for this order.
                    </p>
                  ) : (
                    <div className="space-y-4 py-5">
                      {resolvedItems.map((item) => (
                        <div
                          key={item.key}
                          className="order-card flex items-center justify-between gap-4 rounded-2xl px-4 py-4 sm:px-5"
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain p-1 shadow-lg shadow-[#082217]/40"
                              />
                            ) : (
                              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#173326] text-xs text-gray-300">
                                No image
                              </div>
                            )}

                            <div className="min-w-0">
                              <h3 className="text-lg font-semibold text-[#f5f0df]">
                                {item.name}
                              </h3>
                              <p className="mt-1 text-sm text-gray-300">
                                Quantity: {item.quantity}
                              </p>
                              <p className="mt-1 text-sm font-medium text-[#dfbd6b]">
                                {price(item.price)} each
                              </p>
                            </div>
                          </div>

                          <p className="shrink-0 text-lg font-bold text-[#f6e8ad]">
                            {price(item.price * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Total */}
                  <div className="flex items-center justify-between border-t border-white/10 py-5">
                    <span className="text-sm font-medium text-gray-300">
                      Total Amount
                    </span>
                    <span className="text-2xl font-black text-[#f3e4a3]">
                      {price(total)}
                    </span>
                  </div>

                  {/* Payment details */}
                  <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#061810]/80 p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
                        Payment Method
                      </p>
                      <p className="mt-2 font-semibold text-[#f5f0df]">
                        {order.paymentMethod || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
                        Payment Status
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                          paid
                            ? "bg-emerald-100 text-emerald-800"
                            : cod
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-200 text-gray-800"
                        }`}
                      >
                        {payment}
                      </span>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <footer className="mt-10 text-center">
          <Link
            href="/"
            className="text-sm text-gray-300 transition hover:text-[#dfbd6b]"
          >
            Back to Home
          </Link>
        </footer>
      </div>
    </main>
  );
}
