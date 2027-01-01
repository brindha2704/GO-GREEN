
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";


function AdminMenuIcon({ name }: { name: string }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>;
    case "orders":
      return <svg {...common}><path d="M7 3h10l3 3v15H4V3h3Z" /><path d="M14 3v4h6M8 12h8M8 16h8" /></svg>;
    case "products":
      return <svg {...common}><path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 7 9 5 9-5M3 7v10l9 5 9-5V7M12 12v10" /></svg>;
    case "users":
      return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case "categories":
      return <svg {...common}><path d="M12 3 21 8l-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v8l9 5 9-5V8" /></svg>;
    case "inventory":
      return <svg {...common}><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" /><path d="m4.5 7.8 7.5 4.3 7.5-4.3M12 12v9" /></svg>;
    case "payments":
      return <svg {...common}><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h8M8 11h8M8 15h5" /></svg>;
    case "reports":
      return <svg {...common}><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 6-7" /></svg>;
    default:
      return <svg {...common}><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /><path d="M8 12h8M8 8h5" /></svg>;
  }
}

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
    <main
      className="min-h-screen bg-[#f7f8f8] text-[#20272b]"
      style={{ display: "flex", width: "100%", minWidth: 0, overflowX: "hidden" }}
    >
      {/* Sidebar matching the Go-Green dashboard navigation */}
      <aside
        className="shrink-0 border-r border-[#dce2e4] bg-white"
        style={{
          width: "248px",
          minWidth: "248px",
          minHeight: "100vh",
          flex: "0 0 248px",
        }}
      >
        <div className="flex h-[100px] items-center gap-3 border-b border-[#e4e8e9] px-5">
          <img
            src="/images/logo.png.jpeg"
            alt="Go-Green logo"
            className="h-12 w-12 rounded-xl object-contain"
          />
          <div>
            <p className="text-[18px] font-bold tracking-tight text-[#20272b]">
              GO-GREEN
            </p>
            <p className="text-[12px] font-medium tracking-[0.12em] text-[#64836a]">
              ADMIN PANEL
            </p>
          </div>
        </div>

        <nav className="px-5 py-7">
          <p className="mb-4 px-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#929a9e]">
            MAIN MENU
          </p>

          <div className="flex flex-col gap-2">
            {[
              { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
              { label: "Orders", href: "/admin/orders", icon: "orders" },
              { label: "Products", href: "/admin/products", icon: "products" },
              { label: "Admin Accounts", href: "/admin/accounts", icon: "users" },
              { label: "Customers", href: "/admin/customers", icon: "users" },
              { label: "Categories", href: "/admin/categories", icon: "categories" },
              { label: "Inventory", href: "/admin/inventory", icon: "inventory" },
              { label: "Payments", href: "/admin/payments", icon: "payments" },
              { label: "Reports", href: "/admin/reports", icon: "reports" },
              { label: "Reviews & Enquiries", href: "/admin/reviews", icon: "reviews" },
            ].map((item) => {
              const active = item.label === "Orders";

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[50px] items-center gap-3 rounded-xl border px-3 text-[14px] transition-colors duration-150 ${
                    active
                      ? "border-[#cfe4ca] bg-[#e6f2e3] font-medium text-[#426b49]"
                      : "border-transparent text-[#788187] hover:bg-[#f5f8f5] hover:text-[#283238]"
                  }`}
                >
                  <span className="flex w-5 shrink-0 items-center justify-center">
                    <AdminMenuIcon name={item.icon} />
                  </span>
                  <span>{item.label}</span>
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#b9dcae]" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </aside>

      {/* Main content area must remain beside the sidebar */}
      <section className="min-w-0 flex-1" style={{ flex: "1 1 0%", minWidth: 0 }}>
        <header className="flex min-h-[100px] flex-col justify-center gap-4 border-b border-[#dce2e4] bg-white px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wide text-[#8a9397]">
              Administration / Orders
            </p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight text-[#20272b]">
              Order Management
            </h1>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search orders..."
              aria-label="Search orders"
              className="w-full rounded-xl border border-[#dce2e4] bg-[#f8f9f9] px-4 py-2.5 text-[13px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] sm:w-[195px]"
            />
            <button
              type="button"
              onClick={() => void loadOrders()}
              disabled={loading}
              className="rounded-xl border border-[#dcebd8] bg-white px-5 py-2.5 text-[13px] font-medium text-[#527b59] transition hover:bg-[#f4faf2] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] px-8 py-9">
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[14px] font-medium text-[#527b59]">
                Store performance
              </p>
              <h2 className="mt-2 text-[36px] font-semibold leading-tight tracking-tight text-[#20272b]">
                Order Management
              </h2>
              <p className="mt-2 text-[14px] text-[#879095]">
                Here is what is happening with your store orders.
              </p>
            </div>
            <Link
              href="/admin/dashboard"
              className="text-[13px] font-medium text-[#527b59] transition hover:text-[#315b3c]"
            >
              ← Back to dashboard
            </Link>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
            >
              {error}
            </div>
          )}

          <section
            className="mb-6 grid gap-4"
            style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}
          >
            {[
              {
                title: "Total Revenue",
                value: money(totalValue),
                description: "Total recorded order values",
                icon: "↗",
              },
              {
                title: "Total Orders",
                value: orders.length,
                description: "Orders returned by your database",
                icon: "▤",
              },
              {
                title: "Pending Orders",
                value: pendingCount,
                description: "Orders awaiting completion",
                icon: "◇",
              },
              {
                title: "Completed Orders",
                value: deliveredCount,
                description: "Delivered or completed orders",
                icon: "♧",
              },
            ].map((stat) => (
              <article
                key={stat.title}
                className="rounded-2xl border border-[#e0e4e5] bg-white p-5 shadow-[0_1px_3px_rgba(20,35,30,0.025)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[14px] text-[#899196]">{stat.title}</p>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#d5e4d2] bg-[#e7f1e5] text-[22px] text-[#527b59]">
                    {stat.icon}
                  </span>
                </div>
                <p className="mt-3 break-words text-[32px] font-semibold leading-none tracking-tight text-[#20272b]">
                  {stat.value}
                </p>
                <p className="mt-4 text-[12px] text-[#9aa1a4]">
                  {stat.description}
                </p>
              </article>
            ))}
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#e0e4e5] bg-white shadow-[0_1px_3px_rgba(20,35,30,0.025)]">
            <div className="flex flex-col gap-4 border-b border-[#e8ecec] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h3 className="text-[19px] font-semibold text-[#20272b]">
                  Customer Orders
                </h3>
                <p className="mt-1 text-[13px] text-[#8b9498]">
                  Total order value: {money(totalValue)}
                </p>
                <p className="mt-1 text-[12px] text-[#a0a7aa]">
                  Showing {filteredOrders.length} of {orders.length} orders
                </p>
              </div>
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                aria-label="Filter orders by status"
                className="rounded-xl border border-[#dce2e4] bg-white px-4 py-2.5 text-[13px] text-[#465158] outline-none focus:border-[#a8cba2]"
              >
                <option value="all">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="px-5 py-16 text-center text-[13px] text-[#879095]">
                Loading orders...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="px-5 py-16 text-center text-[13px] text-[#879095]">
                No orders found.
              </div>
            ) : (
              <div className="divide-y divide-[#edf0f0]">
                {filteredOrders.map((order) => {
                  const status = getStatus(order);
                  const updating = updatingId === String(order.id);

                  return (
                    <article
                      key={String(order.id)}
                      className="px-5 py-5 transition hover:bg-[#fcfdfc] sm:px-6"
                    >
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="break-all text-[15px] font-semibold text-[#252e33]">
                              Order #{String(order.id)}
                            </h4>
                            <span
                              className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-medium capitalize ${getStatusClass(status)}`}
                            >
                              {status.replaceAll("_", " ")}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[12px] text-[#929a9e]">
                            {order.created_at
                              ? new Date(order.created_at).toLocaleString("en-IN")
                              : "Date unavailable"}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
                            {order.customer_name && (
                              <p className="text-[#657177]">
                                <span className="font-medium text-[#3c474d]">
                                  Customer:
                                </span>{" "}
                                {order.customer_name}
                              </p>
                            )}
                            {order.phone && (
                              <p className="text-[#657177]">
                                <span className="font-medium text-[#3c474d]">
                                  Phone:
                                </span>{" "}
                                {order.phone}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="xl:min-w-[150px] xl:text-right">
                          <p className="text-[12px] text-[#929a9e]">Order amount</p>
                          <p className="mt-1 text-[22px] font-semibold text-[#20272b]">
                            {money(order.total_amount)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-4 border-t border-[#edf0f0] pt-4 xl:grid-cols-[minmax(0,1fr)_300px]">
                        <div className="min-w-0">
                          <div className="mb-3 flex items-center justify-between">
                            <p className="text-[13px] font-semibold text-[#39454a]">
                              Order Items
                            </p>
                            <span className="text-[11px] text-[#9aa2a5]">
                              {order.items?.length ?? 0} item(s)
                            </span>
                          </div>

                          {order.items && order.items.length > 0 ? (
                            <ul className="grid gap-2 sm:grid-cols-2">
                              {order.items.map((item, index) => {
                                const imageUrl = getItemImage(item);
                                const itemName =
                                  item.product_name ||
                                  item.name ||
                                  item.products?.name ||
                                  "Product";

                                return (
                                  <li
                                    key={String(item.id ?? index)}
                                    className="flex min-w-0 items-center gap-3 rounded-xl border border-[#e7ebeb] bg-[#fafbfb] p-3"
                                  >
                                    <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e5e9e9] bg-white">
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
                                        <span className="px-1 text-center text-[10px] text-[#929a9e]">
                                          Image unavailable
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-[13px] font-medium text-[#354147]">
                                        {itemName}
                                      </p>
                                      <p className="mt-1 text-[12px] text-[#899398]">
                                        Quantity: {item.quantity ?? 1}
                                      </p>
                                      {item.price !== undefined && (
                                        <p className="mt-1 text-[12px] font-medium text-[#527b59]">
                                          {money(item.price)} each
                                        </p>
                                      )}
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <p className="rounded-xl bg-[#fafbfb] px-4 py-4 text-[12px] text-[#929a9e]">
                              No item details available.
                            </p>
                          )}
                        </div>

                        <aside className="rounded-xl border border-[#e4e9e6] bg-[#fbfcfb] p-4">
                          <p className="text-[13px] font-semibold text-[#39454a]">
                            Payment Details
                          </p>
                          {order.payment_method && (
                            <p className="mt-3 text-[12px] text-[#7c878c]">
                              Payment method:{" "}
                              <span className="font-medium text-[#3d484e]">
                                {order.payment_method}
                              </span>
                            </p>
                          )}
                          {order.payment_status && (
                            <p className="mt-2 text-[12px] text-[#7c878c]">
                              Payment status:{" "}
                              <span className="font-medium text-[#3d484e]">
                                {order.payment_status}
                              </span>
                            </p>
                          )}
                          {!order.payment_method && !order.payment_status && (
                            <p className="mt-3 text-[12px] text-[#929a9e]">
                              No payment information available.
                            </p>
                          )}

                          <div className="mt-4 border-t border-[#e8ece9] pt-3">
                            <label
                              htmlFor={`status-${order.id}`}
                              className="mb-2 block text-[12px] font-medium text-[#59666b]"
                            >
                              Update order status
                            </label>
                            <select
                              id={`status-${order.id}`}
                              value={status}
                              disabled={updating}
                              onChange={(event) =>
                                void updateStatus(order.id, event.target.value)
                              }
                              className="w-full rounded-lg border border-[#dce4df] bg-white px-3 py-2.5 text-[12px] capitalize text-[#354147] outline-none focus:border-[#a8cba2] disabled:opacity-50"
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
                              <p className="mt-2 text-[11px] text-[#527b59]">
                                Updating status...
                              </p>
                            )}
                          </div>
                        </aside>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
