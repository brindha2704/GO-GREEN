
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Order = {
  id: string | number;
  total_amount?: number | string;
  status?: string;
  order_status?: string;
  payment_status?: string;
  created_at?: string;
  items?: { product_name?: string; quantity?: number }[];
};

type ChartPoint = {
  date: Date;
  label: string;
  amount: number;
  x: number;
  y: number;
};

const CARD = "rgba(255, 255, 255, 0.96)";

function Icon({ name }: { name: string }) {
  const props = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "orders":
      return (
        <svg {...props}>
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M14 3v5h5M9 12h7M9 16h7" />
        </svg>
      );
    case "products":
      return (
        <svg {...props}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="M3 8v9l9 5 9-5V8M12 13v9" />
        </svg>
      );
    case "accounts":
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="4" />
          <path d="M2 21v-2a7 7 0 0 1 14 0v2M17 4a4 4 0 0 1 0 8M19 14a5 5 0 0 1 3 5v2" />
        </svg>
      );
    case "revenue":
      return (
        <svg {...props}>
          <path d="M3 3v18h18M7 14l4-4 4 3 6-7" />
        </svg>
      );
    case "logout":
      return (
        <svg {...props}>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
  }
}

function money(value: number | string | undefined) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0) || 0);
}

function statusOf(order: Order) {
  return order.order_status || order.status || "pending";
}

function statusClass(status: string) {
  const value = status.toLowerCase();

  if (value.includes("deliver") || value.includes("complete")) {
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-300";
  }
  if (value.includes("cancel")) {
    return "border-red-400/30 bg-red-400/10 text-red-300";
  }
  if (value.includes("ship") || value.includes("process")) {
    return "border-blue-400/30 bg-blue-400/10 text-blue-300";
  }
  return "border-[#a9cda0]/30 bg-[#e4f0e1] text-[#426b49]";
}

function StatCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: string;
  detail: string;
  icon: string;
}) {
  return (
    <article
      className="rounded-2xl border p-5 transition hover:-translate-y-1"
      style={{
        background: CARD,
        borderColor: "rgba(32,39,43,0.12)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base text-[#30383c]/65">{title}</p>
          <p className="mt-3 text-3xl font-bold sm:text-4xl">{value}</p>
        </div>
        <div className="rounded-xl border border-[#d5dcdf] bg-[#e4f0e1] p-3 text-[#426b49]">
          <Icon name={icon} />
        </div>
      </div>
      <p className="mt-4 text-sm text-[#30383c]/55">{detail}</p>
    </article>
  );
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("7");
  const [chart, setChart] = useState<ChartPoint[]>([]);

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
          result.message || result.error || "Unable to load orders."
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

  const stats = useMemo(() => {
    const revenue = orders.reduce(
      (sum, order) => sum + (Number(order.total_amount) || 0),
      0
    );

    const pending = orders.filter((order) => {
      const status = statusOf(order).toLowerCase();
      return (
        status.includes("pending") ||
        status.includes("process") ||
        status.includes("confirm")
      );
    }).length;

    const completed = orders.filter((order) => {
      const status = statusOf(order).toLowerCase();
      return status.includes("deliver") || status.includes("complete");
    }).length;

    return { revenue, total: orders.length, pending, completed };
  }, [orders]);

  useEffect(() => {
    const days = Number(period);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const points = Array.from({ length: days }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - days + index + 1);

      return {
        date,
        label:
          days === 7
            ? date.toLocaleDateString("en-IN", { weekday: "short" })
            : date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
              }),
        amount: 0,
      };
    });

    for (const order of orders) {
      if (!order.created_at) continue;

      const date = new Date(order.created_at);
      if (Number.isNaN(date.getTime())) continue;
      date.setHours(0, 0, 0, 0);

      const point = points.find(
        (item) => item.date.getTime() === date.getTime()
      );

      if (point) {
        point.amount += Number(order.total_amount) || 0;
      }
    }

    const max = Math.max(...points.map((point) => point.amount), 1);

    const chartPoints: ChartPoint[] = points.map((point, index) => ({
      ...point,
      x: (index / Math.max(days - 1, 1)) * 100,
      y: 95 - (point.amount / max) * 80,
    }));

    setChart(chartPoints);
  }, [orders, period]);

  const linePoints = chart.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPoints = `0,100 ${linePoints} 100,100`;

  const recentOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...orders]
      .filter((order) =>
        [
          order.id,
          statusOf(order),
          order.payment_status ?? "",
          ...(order.items ?? []).map((item) => item.product_name ?? ""),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)
      )
      .sort(
        (a, b) =>
          new Date(b.created_at ?? 0).getTime() -
          new Date(a.created_at ?? 0).getTime()
      )
      .slice(0, 6);
  }, [orders, search]);

  async function logout() {
    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        setError("Logout failed. Please try again.");
        return;
      }

      window.location.href = "/admin/login";
    } catch {
      setError("Unable to log out. Please try again.");
    }
  }

  const navigation = [
  { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
  { label: "Orders", href: "/admin/orders", icon: "orders" },
  { label: "Products", href: "/admin/products", icon: "products" },
  { label: "Admin Accounts", href: "/admin/accounts", icon: "accounts" },
  { label: "Customers", href: "/admin/customers", icon: "accounts" },
  { label: "Categories", href: "/admin/categories", icon: "products" },
  { label: "Inventory", href: "/admin/inventory", icon: "products" },
  { label: "Payments", href: "/admin/payments", icon: "orders" },
  { label: "Reports", href: "/admin/reports", icon: "revenue" },
  { label: "Reviews & Enquiries", href: "/admin/reviews", icon: "accounts" },
];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f7f8] text-[#20272b]">
      {/* Original Go-Green background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "none",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#ffffff]"
      />

      <div className="relative z-10 flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-[#d5dcdf] bg-[#ffffff] p-5 backdrop-blur-xl lg:flex">
          <Link href="/admin/dashboard" className="flex items-center gap-3 py-3">
            <img
              src="/images/logo.png.jpeg"
              alt="Go-Green logo"
              className="h-12 w-12 rounded-lg object-contain"
            />
            <div>
              <p className="text-xl font-bold tracking-wide">GO-GREEN</p>
              <p className="text-sm tracking-widest text-[#426b49]">
                ADMIN PANEL
              </p>
            </div>
          </Link>

          <p className="mb-3 mt-10 px-3 text-xs font-bold tracking-[0.25em] text-[#30383c]/50">
            MAIN MENU
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const active = item.label === "Dashboard";

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-base transition ${
                    active
                      ? "border-[#a9cda0]/35 bg-[#e4f0e1] text-[#426b49]"
                      : "border-transparent text-[#30383c]/65 hover:border-[#dce2e5] hover:bg-gray-100 hover:text-[#20272b]"
                  }`}
                >
                  <Icon name={item.icon} />
                  {item.label}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#b9dcae]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-[#d5dcdf] bg-[#e4f0e1] p-4">
            <p className="font-semibold">Go-Green Shop</p>
            <p className="mt-2 text-sm leading-5 text-[#30383c]/60">
              Manage your products and store activity.
            </p>
            <Link
              href="/shop"
              className="mt-4 flex items-center justify-between text-base text-[#426b49] hover:text-[#20272b]"
            >
              Visit storefront <Icon name="arrow" />
            </Link>
          </div>

          <button
            onClick={logout}
            className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-base text-[#30383c]/65 hover:bg-red-400/10 hover:text-red-300"
          >
            <Icon name="logout" /> Logout
          </button>
        </aside>

        {/* Dashboard content */}
        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d5dcdf] bg-white px-5 py-5 backdrop-blur-xl sm:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <img
                src="/images/logo.png.jpeg"
                alt="Go-Green logo"
                className="h-10 w-10 object-contain"
              />
              <div>
                <p className="font-bold">GO-GREEN</p>
                <p className="text-sm text-[#426b49]">Admin Dashboard</p>
              </div>
            </div>

            <div className="hidden sm:block">
              <p className="text-sm text-[#30383c]/55">ADMINISTRATION / OVERVIEW</p>
              <h1 className="mt-1 text-3xl font-semibold">Dashboard</h1>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search orders..."
                className="w-36 rounded-xl border border-[#dce2e5] bg-[#f7f9fa] px-3 py-2 text-base outline-none placeholder:text-[#30383c]/50 focus:border-[#a9cda0] sm:w-48"
              />
              <button
                onClick={() => void loadOrders()}
                disabled={loading}
                className="rounded-xl border border-[#a9cda0]/30 px-4 py-2 text-base text-[#426b49] hover:bg-[#e4f0e1] disabled:opacity-50"
              >
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-[1550px] space-y-6 p-5 pb-24 sm:p-8">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-400/30 bg-red-950/70 p-4 text-base text-red-200"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-base text-[#426b49]">Store performance</p>
                <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
                  Welcome back, Admin
                </h2>
                <p className="mt-2 text-base text-[#30383c]/65">
                  Here is what is happening with your store.
                </p>
              </div>
              <Link
                href="/admin/products"
                className="rounded-xl bg-[#b9dcae] px-5 py-3 text-base font-semibold text-[#20272b] transition hover:bg-[#cce8c2]"
              >
                + Manage Products
              </Link>
            </div>

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
              <StatCard
                title="Total Revenue"
                value={money(stats.revenue)}
                detail="Total recorded order values"
                icon="revenue"
              />
              <StatCard
                title="Total Orders"
                value={String(stats.total)}
                detail="Orders returned by your database"
                icon="orders"
              />
              <StatCard
                title="Pending Orders"
                value={String(stats.pending)}
                detail="Orders awaiting completion"
                icon="products"
              />
              <StatCard
                title="Completed Orders"
                value={String(stats.completed)}
                detail="Delivered or completed orders"
                icon="accounts"
              />
            </div>

            <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.8fr)]">
              <div className="min-w-0 space-y-6">
                {/* Revenue chart */}
                <section
                  className="rounded-2xl border p-5 sm:p-6"
                  style={{
                    background: CARD,
                    borderColor: "rgba(32,39,43,0.12)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-semibold">Revenue Overview</h3>
                      <p className="mt-1 text-base text-[#30383c]/60">
                        Order values by creation date
                      </p>
                    </div>
                    <select
                      value={period}
                      onChange={(event) => setPeriod(event.target.value)}
                      className="rounded-lg border border-[#d5dcdf] bg-white px-3 py-2 text-base outline-none"
                    >
                      <option value="7">Last 7 days</option>
                      <option value="14">Last 14 days</option>
                      <option value="30">Last 30 days</option>
                    </select>
                  </div>

                  <p className="mt-6 text-4xl font-semibold">
                    {money(
                      chart.reduce((sum, point) => sum + point.amount, 0)
                    )}
                  </p>
                  <p className="mt-1 text-sm text-[#30383c]/55">
                    Recorded order value for this period
                  </p>

                  <div className="mt-6 h-52 w-full">
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="h-full w-full overflow-visible"
                      role="img"
                      aria-label="Revenue chart"
                    >
                      <defs>
                        <linearGradient
                          id="goGreenRevenueFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#b9dcae"
                            stopOpacity=".28"
                          />
                          <stop
                            offset="100%"
                            stopColor="#b9dcae"
                            stopOpacity="0"
                          />
                        </linearGradient>
                      </defs>
                      {[20, 40, 60, 80].map((y) => (
                        <line
                          key={y}
                          x1="0"
                          y1={y}
                          x2="100"
                          y2={y}
                          stroke="#111111"
                          strokeOpacity=".12"
                          strokeDasharray="1 2"
                        />
                      ))}
                      <polygon
                        points={areaPoints}
                        fill="url(#goGreenRevenueFill)"
                      />
                      <polyline
                        points={linePoints}
                        fill="none"
                        stroke="#b9dcae"
                        strokeWidth=".8"
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                      {chart.map((point) => (
                        <circle
                          key={point.date.toISOString()}
                          cx={point.x}
                          cy={point.y}
                          r="1.2"
                          fill="#b9dcae"
                        />
                      ))}
                    </svg>
                  </div>

                  <div className="mt-3 flex justify-between gap-1">
                    {chart.map((point, index) => (
                      <span
                        key={point.date.toISOString()}
                        className="text-xs text-[#30383c]/55 sm:text-sm"
                      >
                        {Number(period) === 7 ||
                        index === 0 ||
                        index === chart.length - 1 ||
                        index % 5 === 0
                          ? point.label
                          : ""}
                      </span>
                    ))}
                  </div>
                </section>

                {/* ONE recent-orders panel; full management remains on /admin/orders */}
                <section
                  className="overflow-hidden rounded-2xl border"
                  style={{
                    background: CARD,
                    borderColor: "rgba(32,39,43,0.12)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce2e5] p-5">
                    <div>
                      <h3 className="text-xl font-semibold">Recent Orders</h3>
                      <p className="mt-1 text-base text-[#30383c]/60">
                        Latest customer orders
                      </p>
                    </div>
                    <Link
                      href="/admin/orders"
                      className="flex items-center gap-2 text-base text-[#426b49] hover:text-[#20272b]"
                    >
                      View all orders <Icon name="arrow" />
                    </Link>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-base">
                      <thead className="bg-[#f7f9fa] text-sm text-[#30383c]/55">
                        <tr>
                          <th className="px-5 py-4 font-medium">Order ID</th>
                          <th className="px-5 py-4 font-medium">Date</th>
                          <th className="px-5 py-4 font-medium">Amount</th>
                          <th className="px-5 py-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/10">
                        {loading && orders.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-5 py-10 text-center text-[#30383c]/60"
                            >
                              Loading orders...
                            </td>
                          </tr>
                        ) : recentOrders.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-5 py-10 text-center text-[#30383c]/60"
                            >
                              {search
                                ? "No matching orders found."
                                : "No orders available yet."}
                            </td>
                          </tr>
                        ) : (
                          recentOrders.map((order) => {
                            const status = statusOf(order);

                            return (
                              <tr
                                key={String(order.id)}
                                className="transition hover:bg-[#f7f9fa]"
                              >
                                <td className="px-5 py-4 font-medium">
                                  #{String(order.id).slice(0, 8)}
                                </td>
                                <td className="whitespace-nowrap px-5 py-4 text-[#30383c]/65">
                                  {order.created_at
                                    ? new Date(
                                        order.created_at
                                      ).toLocaleDateString("en-IN")
                                    : "—"}
                                </td>
                                <td className="whitespace-nowrap px-5 py-4">
                                  {money(order.total_amount)}
                                </td>
                                <td className="px-5 py-4">
                                  <span
                                    className={`inline-flex rounded-full border px-3 py-1 text-sm capitalize ${statusClass(status)}`}
                                  >
                                    {status.replaceAll("_", " ")}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Right-side summary and shortcuts */}
              <div className="space-y-6">
                <section
                  className="rounded-2xl border p-5 sm:p-6"
                  style={{
                    background: CARD,
                    borderColor: "rgba(32,39,43,0.12)",
                  }}
                >
                  <h3 className="text-xl font-semibold">Order Summary</h3>
                  <p className="mt-1 text-base text-[#30383c]/60">
                    Current order status
                  </p>

                  <div className="mt-6 space-y-5">
                    {[
                      { label: "Pending", value: stats.pending, color: "#b9dcae" },
                      { label: "Completed", value: stats.completed, color: "#65c99a" },
                      {
                        label: "Other statuses",
                        value: Math.max(
                          0,
                          stats.total - stats.pending - stats.completed
                        ),
                        color: "#85a9ff",
                      },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="mb-2 flex justify-between text-base">
                          <span className="text-[#30383c]/70">{item.label}</span>
                          <span>{item.value}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#e9eef0]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${
                                stats.total
                                  ? (item.value / stats.total) * 100
                                  : 0
                              }%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/admin/orders"
                    className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-[#a9cda0]/30 py-3 text-base text-[#426b49] hover:bg-[#e4f0e1]"
                  >
                    Open Orders <Icon name="arrow" />
                  </Link>
                </section>

                <section
                  className="rounded-2xl border p-5 sm:p-6"
                  style={{
                    background: CARD,
                    borderColor: "rgba(32,39,43,0.12)",
                  }}
                >
                  <h3 className="text-xl font-semibold">Quick Actions</h3>
                  <p className="mt-1 text-base text-[#30383c]/60">
                    Store management shortcuts
                  </p>

                  <div className="mt-5 space-y-3">
                    {[
                      {
                        title: "Manage Products",
                        description: "Review store inventory",
                        icon: "products",
                        href: "/admin/products",
                      },
                      {
                        title: "Admin Accounts",
                        description: "Manage administrator accounts",
                        icon: "accounts",
                        href: "/admin/accounts",
                      },
                    ].map((item) => (
                      <Link
                        key={item.title}
                        href={item.href}
                        className="group flex items-center gap-3 rounded-xl border border-[#dce2e5] bg-[#f7f9fa] p-4 transition hover:border-[#a9cda0]/35 hover:bg-[#e4f0e1]"
                      >
                        <span className="rounded-lg bg-[#e4f0e1] p-3 text-[#426b49]">
                          <Icon name={item.icon} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-medium">
                            {item.title}
                          </span>
                          <span className="mt-1 block text-sm text-[#30383c]/55">
                            {item.description}
                          </span>
                        </span>
                        <Icon name="arrow" />
                      </Link>
                    ))}
                  </div>
                </section>

                <section
                  className="rounded-2xl border p-5"
                  style={{
                    background: CARD,
                    borderColor: "rgba(32,39,43,0.12)",
                  }}
                >
                  <p className="text-sm font-semibold tracking-[0.2em] text-[#426b49]">
                    GO-GREEN SHOP
                  </p>
                  <h3 className="mt-3 text-xl font-semibold">
                    Sustainable living starts here.
                  </h3>
                  <p className="mt-2 text-base leading-6 text-[#30383c]/65">
                    Keep your products organized and your customer orders up to date.
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-flex items-center gap-2 text-base text-[#426b49] hover:text-[#20272b]"
                  >
                    Visit shop <Icon name="arrow" />
                  </Link>
                </section>
              </div>
            </div>

            <footer className="border-t border-[#a9cda0]/15 py-5 text-center text-sm text-[#30383c]/50">
              Go-Green Shop Admin Dashboard
            </footer>
          </div>
        </section>
      </div>

      {/* Mobile navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#d5dcdf] bg-[#ffffff] px-2 py-2 backdrop-blur-xl lg:hidden">
        {navigation.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`flex flex-col items-center gap-1 rounded-lg py-2 text-xs ${
              item.label === "Dashboard"
                ? "text-[#426b49]"
                : "text-[#30383c]/65"
            }`}
          >
            <Icon name={item.icon} />
            <span>
              {item.label === "Admin Accounts" ? "Accounts" : item.label}
            </span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
