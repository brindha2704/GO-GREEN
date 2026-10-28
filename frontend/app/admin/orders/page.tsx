
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type OrderItem = {
  id?: string | number;
  product_name?: string;
  name?: string;
  quantity?: number;
  price?: number | string;
  image?: string | null;
  image_url?: string | null;
  imageUrl?: string | null;
  product_image?: string | null;
  product_image_url?: string | null;
  products?: { image?: string | null; image_url?: string | null; name?: string | null } | null;
};

type Order = {
  id: string | number;
  total_amount?: number | string;
  status?: string;
  order_status?: string;
  payment_status?: string;
  payment_method?: string;
  created_at?: string;
  customer_name?: string;
  phone?: string;
  items?: OrderItem[];
};

const STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const CARD = "rgba(6, 24, 16, 0.94)";

function money(value: number | string | undefined) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0) || 0);
}

function getStatus(order: Order) {
  return order.status || order.order_status || "pending";
}

function getItemImage(item: OrderItem): string {
  const value =
    item.image ||
    item.image_url ||
    item.imageUrl ||
    item.product_image ||
    item.product_image_url ||
    item.products?.image ||
    item.products?.image_url;

  return typeof value === "string" ? value.trim() : "";
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
      return "border-green-400/30 bg-green-400/10 text-green-300";
    case "cancelled":
      return "border-red-400/30 bg-red-400/10 text-red-300";
    case "shipped":
      return "border-blue-400/30 bg-blue-400/10 text-blue-300";
    default:
      return "border-[#e4c56e]/30 bg-[#e4c56e]/10 text-[#e4c56e]";
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/orders", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.details ||
            result.message ||
            result.error ||
            "Unable to load orders."
        );
      }

      const data = Array.isArray(result)
        ? result
        : Array.isArray(result.orders)
          ? result.orders
          : [];

      setOrders(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  async function updateStatus(id: string | number, status: string) {
    setUpdatingId(String(id));
    setError("");

    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, status }),
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!response.ok) {
        console.error("Order status update failed:", result);

        throw new Error(
          result.details ||
            result.message ||
            result.error ||
            `Unable to update order status (${response.status}).`
        );
      }

      await loadOrders();
    } catch (err) {
      console.error("Order status update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const status = getStatus(order).toLowerCase();

      const matchesFilter = filter === "all" || status === filter;

      const searchText = [
        order.id,
        order.customer_name ?? "",
        order.phone ?? "",
        status,
        order.payment_method ?? "",
        ...(order.items ?? []).flatMap((item) => [
          item.product_name ?? "",
          item.name ?? "",
        ]),
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(query);
    });
  }, [orders, search, filter]);

  const totalValue = orders.reduce(
    (sum, order) => sum + (Number(order.total_amount) || 0),
    0
  );

  const pendingCount = orders.filter((order) =>
    ["pending", "confirmed", "processing"].includes(
      getStatus(order).toLowerCase()
    )
  ).length;

  const deliveredCount = orders.filter(
    (order) => getStatus(order).toLowerCase() === "delivered"
  ).length;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03170f] text-[#f5f0df]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(rgba(3,23,15,.78),rgba(3,23,15,.94)),url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1600px] p-5 sm:p-8">
        <Link
          href="/admin/dashboard"
          className="text-sm text-[#e4c56e] hover:text-white"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-8 flex flex-wrap items-center justify-between gap-5 border-b border-[#e4c56e]/20 pb-8">
          <div className="flex items-center gap-4">
            <img
              src="/images/logo.png.jpeg"
              alt="Go-Green logo"
              className="h-16 w-16 rounded-xl object-contain"
            />

            <div>
              <p className="text-xs font-bold tracking-[0.3em] text-[#e4c56e]">
                GO-GREEN SHOP
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                Order Management
              </h1>
              <p className="mt-2 text-sm text-white/60">
                Manage customer orders and delivery status.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadOrders()}
            disabled={loading}
            className="rounded-xl bg-[#e4c56e] px-6 py-3 font-semibold text-[#102116] hover:bg-[#f0d98c] disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 break-words rounded-xl border border-red-400/40 bg-red-950/70 p-4 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <section className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { title: "Total Orders", value: orders.length },
            { title: "Pending / Processing", value: pendingCount },
            { title: "Delivered Orders", value: deliveredCount },
          ].map((stat) => (
            <article
              key={stat.title}
              className="rounded-2xl border p-6"
              style={{
                background: CARD,
                borderColor: "rgba(228,197,110,0.2)",
              }}
            >
              <p className="text-sm text-white/60">{stat.title}</p>
              <p className="mt-3 text-3xl font-bold text-[#e4c56e]">
                {stat.value}
              </p>
            </article>
          ))}
        </section>

        <section
          className="mt-6 rounded-2xl border p-5 sm:p-8"
          style={{
            background: CARD,
            borderColor: "rgba(228,197,110,0.2)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">Customer Orders</h2>
              <p className="mt-2 text-sm text-white/55">
                Total order value: {money(totalValue)}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search orders..."
                className="w-full rounded-xl border border-[#e4c56e]/25 bg-black/20 px-4 py-3 text-sm outline-none placeholder:text-white/40 focus:border-[#e4c56e] sm:w-64"
              />

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-[#e4c56e]/25 bg-[#061810] px-4 py-3 text-sm outline-none"
              >
                <option value="all">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center text-white/60">
              Loading orders...
            </p>
          ) : filteredOrders.length === 0 ? (
            <p className="py-12 text-center text-white/60">
              No orders found.
            </p>
          ) : (
            <div className="mt-7 space-y-5">
              {filteredOrders.map((order) => {
                const status = getStatus(order);
                const updating = updatingId === String(order.id);

                return (
                  <article
                    key={String(order.id)}
                    className="rounded-xl border border-white/10 bg-black/10 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold">
                          Order #{String(order.id)}
                        </p>

                        <p className="mt-2 text-sm text-white/55">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleString("en-IN")
                            : "Date unavailable"}
                        </p>

                        {order.customer_name && (
                          <p className="mt-2 text-sm">
                            Customer: {order.customer_name}
                          </p>
                        )}

                        {order.phone && (
                          <p className="mt-1 text-sm text-white/60">
                            Phone: {order.phone}
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="text-xl font-bold text-[#e4c56e]">
                          {money(order.total_amount)}
                        </p>

                        <span
                          className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs capitalize ${getStatusClass(status)}`}
                        >
                          {status.replaceAll("_", " ")}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-white/10 pt-4">
                      <p className="text-sm font-semibold text-[#e4c56e]">
                        Order Items
                      </p>

                      {order.items && order.items.length > 0 ? (
                        <ul className="mt-3 space-y-3">
                          {order.items.map((item, index) => {
                            const imageUrl = getItemImage(item);
                            const itemName =
                              item.product_name || item.name || item.products?.name || "Product";

                            return (
                              <li
                                key={String(item.id ?? index)}
                                className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white/80"
                              >
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#123426]">
                                  {imageUrl ? (
                                    <img
                                      src={imageUrl}
                                      alt={itemName}
                                      loading="lazy"
                                      className="h-full w-full object-contain"
                                      onError={(event) => {
                                        event.currentTarget.style.display = "none";
                                      }}
                                    />
                                  ) : (
                                    <span className="px-1 text-center text-[10px] text-white/45">Image unavailable</span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold text-white">{itemName}</p>
                                  <p className="mt-1 text-white/60">Quantity: {item.quantity ?? 1}</p>
                                  {item.price !== undefined && (
                                    <p className="mt-1 font-medium text-[#e4c56e]">{money(item.price)} each</p>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-white/45">
                          No item details available.
                        </p>
                      )}

                      {order.payment_method && (
                        <p className="mt-4 text-sm text-white/60">
                          Payment method: {order.payment_method}
                        </p>
                      )}

                      {order.payment_status && (
                        <p className="mt-2 text-sm text-white/60">
                          Payment status: {order.payment_status}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                      <label
                        htmlFor={`status-${order.id}`}
                        className="text-sm text-white/70"
                      >
                        Change status
                      </label>

                      <select
                        id={`status-${order.id}`}
                        value={status}
                        disabled={updating}
                        onChange={(event) =>
                          void updateStatus(order.id, event.target.value)
                        }
                        className="rounded-lg border border-[#e4c56e]/30 bg-[#061810] px-3 py-2 text-sm capitalize outline-none focus:border-[#e4c56e] disabled:opacity-50"
                      >
                        {!STATUSES.includes(status) && (
                          <option value={status}>{status}</option>
                        )}

                        {STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {option.charAt(0).toUpperCase() + option.slice(1)}
                          </option>
                        ))}
                      </select>

                      {updating && (
                        <span className="text-sm text-[#e4c56e]">
                          Updating...
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-white/40">
          Go-Green Shop Admin
        </footer>
      </div>
    </main>
  );
}
