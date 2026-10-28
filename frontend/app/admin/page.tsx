"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type OrderItem = {
  id?: string;
  order_id?: string;
  product_id?: string;
  product_name?: string;
  quantity?: number;
  unit_price?: number | string;
};

type OrderPayment = {
  payment_method?: string;
  payment_status?: string;
  amount?: number | string;
};

type Order = {
  id: string;
  user_id?: string;
  total_amount?: number | string;
  payment_method?: string;
  payment_status?: string;
  status?: string;
  order_status?: string;
  created_at?: string;
  items?: OrderItem[];
  payments?: OrderPayment[];
};

const STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function money(value: number | string | undefined) {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function dateLabel(value?: string) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-IN");
}

function label(value?: string) {
  return (value || "pending").replaceAll("_", " ");
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/orders", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/admin/login";
          return;
        }

        throw new Error(
          result.message ||
            `Unable to load orders (${response.status}).`
        );
      }

      setOrders(Array.isArray(result.orders) ? result.orders : []);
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

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const status = (
        order.order_status ||
        order.status ||
        "pending"
      ).toLowerCase();

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      const text = [
        order.id,
        order.user_id,
        order.payment_method,
        ...(order.items ?? []).map((item) => item.product_name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && text.includes(query);
    });
  }, [orders, search, statusFilter]);

  const totalValue = orders.reduce(
    (sum, order) => sum + Number(order.total_amount ?? 0),
    0
  );

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id);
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

      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/admin/login";
          return;
        }

        throw new Error(
          result.message || "Unable to update order status."
        );
      }

      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update order."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03170f] text-[#f5f0df]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#03170f]/65"
      />

      <div className="relative z-10 mx-auto max-w-[1600px] px-5 py-8 sm:px-8 lg:px-12">
        <header className="flex flex-col justify-between gap-6 border-b border-[#e4c56e]/25 pb-8 lg:flex-row lg:items-center">
          <div>
            <Link
              href="/admin/dashboard"
              className="text-sm text-[#e4c56e] transition hover:text-[#f0d98c]"
            >
              ← Back to Dashboard
            </Link>

            <div className="mt-7 flex items-center gap-4">
              <img
                src="/images/logo.png.jpeg"
                alt="Go-Green logo"
                width={76}
                height={76}
                className="h-[76px] w-[76px] shrink-0 rounded-xl border border-[#e4c56e]/20 bg-[#061810] object-contain p-1"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />

              <div>
                <p className="text-xs font-bold tracking-[0.35em] text-[#e4c56e]">
                  GO-GREEN
                </p>

                <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                  Order Management
                </h1>

                <p className="mt-2 text-sm text-white/75">
                  Review and manage customer orders from your database.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void loadOrders()}
              disabled={loading}
              className="rounded-full bg-[#e4c56e] px-6 py-3 font-semibold text-[#172315] transition hover:bg-[#f0d98c] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh Orders"}
            </button>

            <Link
              href="/admin/products"
              className="rounded-full border border-[#e4c56e]/40 bg-[#03170f]/50 px-6 py-3 transition hover:bg-[#e4c56e]/10"
            >
              Products
            </Link>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-400/30 bg-red-950/70 p-4 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <section className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e4c56e]/25 bg-[#09291c]/90 p-6 shadow-xl backdrop-blur-md">
            <p className="text-sm text-white/75">Total Orders</p>
            <p className="mt-4 text-3xl font-bold text-[#e4c56e]">
              {orders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#e4c56e]/25 bg-[#09291c]/90 p-6 shadow-xl backdrop-blur-md">
            <p className="text-sm text-white/75">Total Order Value</p>
            <p className="mt-4 text-3xl font-bold text-[#e4c56e]">
              {money(totalValue)}
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-[#e4c56e]/25 bg-[#08271b]/95 p-5 shadow-2xl backdrop-blur-md sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-xl font-bold">Customer Orders</h2>
              <p className="mt-1 text-sm text-white/70">
                {filteredOrders.length} of {orders.length} orders
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order, customer or product"
                className="w-full rounded-xl border border-[#e4c56e]/25 bg-[#031b12]/95 px-4 py-3 text-sm outline-none placeholder:text-white/45 focus:border-[#e4c56e] sm:w-80"
              />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-[#e4c56e]/25 bg-[#031b12] px-4 py-3 text-sm capitalize outline-none focus:border-[#e4c56e]"
              >
                <option value="all">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {label(status)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading && orders.length === 0 ? (
            <p className="py-16 text-center text-white/70">
              Loading customer orders...
            </p>
          ) : filteredOrders.length === 0 ? (
            <p className="py-16 text-center text-white/70">
              No matching orders found.
            </p>
          ) : (
            <div className="mt-7 space-y-5">
              {filteredOrders.map((order) => {
                const status =
                  order.order_status || order.status || "pending";
                const payment = order.payments?.[0];

                return (
                  <article
                    key={order.id}
                    className="rounded-xl border border-[#e4c56e]/20 bg-[#031b12]/90 p-5 transition hover:border-[#e4c56e]/40 sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-4 border-b border-[#e4c56e]/20 pb-5 md:flex-row md:items-start">
                      <div className="min-w-0">
                        <p className="text-xs tracking-[0.2em] text-white/65">
                          ORDER ID
                        </p>
                        <p className="mt-2 break-all font-semibold text-[#e4c56e]">
                          {order.id}
                        </p>
                        <p className="mt-2 text-xs text-white/70">
                          {dateLabel(order.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-full border border-[#e4c56e]/30 px-4 py-2 text-xs capitalize">
                          {label(status)}
                        </span>

                        <select
                          aria-label={`Update order ${order.id} status`}
                          value={status}
                          disabled={updatingId === order.id}
                          onChange={(event) =>
                            void updateStatus(order.id, event.target.value)
                          }
                          className="rounded-lg border border-[#e4c56e]/30 bg-[#09291c] px-3 py-2 text-sm capitalize outline-none focus:border-[#e4c56e] disabled:opacity-50"
                        >
                          {STATUSES.map((option) => (
                            <option key={option} value={option}>
                              {label(option)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-5 border-b border-[#e4c56e]/20 py-5 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="min-w-0">
                        <p className="text-xs text-white/65">
                          Customer User ID
                        </p>
                        <p className="mt-2 break-all text-sm">
                          {order.user_id || "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-white/65">
                          Payment Method
                        </p>
                        <p className="mt-2 text-sm">
                          {payment?.payment_method ||
                            order.payment_method ||
                            "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-white/65">
                          Payment Status
                        </p>
                        <p className="mt-2 text-sm capitalize">
                          {payment?.payment_status ||
                            order.payment_status ||
                            "Not recorded"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-white/65">Order Total</p>
                        <p className="mt-2 text-lg font-bold text-[#e4c56e]">
                          {money(order.total_amount)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-5">
                      <h3 className="font-semibold">Ordered Products</h3>

                      {order.items?.length ? (
                        <div className="mt-3 space-y-3">
                          {order.items.map((item, index) => (
                            <div
                              key={
                                item.id ||
                                `${order.id}-${item.product_id || index}`
                              }
                              className="flex flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#061810]/95 p-4 sm:flex-row sm:items-center"
                            >
                              <div>
                                <p className="font-medium">
                                  {item.product_name ||
                                    item.product_id ||
                                    "Product"}
                                </p>
                                <p className="mt-1 text-sm text-white/65">
                                  Quantity: {item.quantity ?? 0}
                                </p>
                              </div>

                              <p className="font-semibold text-[#e4c56e]">
                                {money(
                                  Number(item.unit_price ?? 0) *
                                    Number(item.quantity ?? 0)
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 text-sm text-white/60">
                          No order items found.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs tracking-wide text-white/50">
          GO-GREEN · Order Administration
        </footer>
      </div>
    </main>
  );
}
