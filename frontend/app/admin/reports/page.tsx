
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";

type OrderItem = {
  id?: string | number;
  order_id?: string | number;
  product_id?: string | number;
  product_name?: string;
  name?: string;
  quantity?: number | string;
  price?: number | string;
  unit_price?: number | string;
  subtotal?: number | string;
};

type Order = {
  id: string | number;
  total_amount?: number | string;
  total?: number | string;
  status?: string;
  created_at?: string;
  items?: OrderItem[];
};

type Period = "7" | "30" | "90" | "all";

const GOLD = "#315d3c";
const BORDER = "#e2e9e1";
const PANEL = "#ffffff";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const numberValue = (value: unknown) => {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
};

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
};

const labelStatus = (value?: string) =>
  (value || "Unknown")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

function MetricCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: string;
}) {
  return (
    <section className="report-metric">
      <div className="report-metric-top">
        <span>{title}</span>
        <span className="report-metric-icon">{icon}</span>
      </div>
      <div className="report-metric-value">{value}</div>
      <p className="report-metric-description">{description}</p>
    </section>
  );
}

export default function AdminReportsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [period, setPeriod] = useState<Period>("90");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Set the current time after mount so server and client render consistently.
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    setCurrentTime(Date.now());
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/orders", {
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load report data.");
      }

      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load reports.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const filteredOrders = useMemo(() => {
    if (period === "all" || currentTime === null) return orders;

    const cutoff = new Date(currentTime);
    cutoff.setDate(cutoff.getDate() - Number(period));
    cutoff.setHours(0, 0, 0, 0);

    return orders.filter((order) => {
      if (!order.created_at) return false;
      const date = new Date(order.created_at);
      return !Number.isNaN(date.getTime()) && date >= cutoff;
    });
  }, [orders, period, currentTime]);

  const metrics = useMemo(() => {
    const salesOrders = filteredOrders.filter(
      (order) => (order.status || "").toLowerCase() !== "cancelled",
    );

    const totalSales = salesOrders.reduce(
      (sum, order) =>
        sum + numberValue(order.total_amount ?? order.total),
      0,
    );

    const delivered = filteredOrders.filter((order) =>
      ["delivered", "completed"].includes(
        (order.status || "").toLowerCase(),
      ),
    ).length;

    const statusCounts: Record<string, number> = {};
    const productMap: Record<
      string,
      { quantity: number; sales: number }
    > = {};

    filteredOrders.forEach((order) => {
      const status = labelStatus(order.status);
      statusCounts[status] = (statusCounts[status] || 0) + 1;

      if ((order.status || "").toLowerCase() === "cancelled") return;

      (order.items || []).forEach((item) => {
        const name = item.product_name || item.name || "Unknown product";
        const quantity = numberValue(item.quantity) || 1;
        const unitPrice = numberValue(item.unit_price ?? item.price);
        const subtotal =
          item.subtotal !== undefined && item.subtotal !== null
            ? numberValue(item.subtotal)
            : unitPrice * quantity;

        if (!productMap[name]) {
          productMap[name] = { quantity: 0, sales: 0 };
        }

        productMap[name].quantity += quantity;
        productMap[name].sales += subtotal;
      });
    });

    const topProducts = Object.entries(productMap)
      .sort((a, b) => b[1].quantity - a[1].quantity)
      .slice(0, 5);

    const salesByDate: Record<string, number> = {};

    salesOrders.forEach((order) => {
      const date = order.created_at
        ? new Date(order.created_at)
        : null;

      if (!date || Number.isNaN(date.getTime())) return;

      const key = date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });

      salesByDate[key] =
        (salesByDate[key] || 0) +
        numberValue(order.total_amount ?? order.total);
    });

    return {
      totalSales,
      totalOrders: filteredOrders.length,
      averageOrderValue: salesOrders.length
        ? totalSales / salesOrders.length
        : 0,
      delivered,
      statusCounts,
      topProducts,
      salesByDate: Object.entries(salesByDate).slice(-7),
    };
  }, [filteredOrders]);

  const maxSales = Math.max(
    1,
    ...metrics.salesByDate.map(([, value]) => value),
  );

  function exportCSV() {
    const rows = [
      ["Order ID", "Date", "Status", "Total"],
      ...filteredOrders.map((order) => [
        String(order.id),
        order.created_at || "",
        order.status || "Unknown",
        String(numberValue(order.total_amount ?? order.total)),
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${value.replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "go-green-reports.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const panelStyle: CSSProperties = {
    background: PANEL,
    border: `1px solid ${BORDER}`,
    borderRadius: 14,
    padding: 26,
    boxShadow: "0 3px 12px rgba(25, 55, 34, .035)",
  };

  return (
    <main className="reports-page">
      <style>{`
        * { box-sizing: border-box; }

        .reports-page {
          min-height: 100vh;
          width: 100%;
          padding: 38px clamp(22px, 4vw, 64px);
          color: #17231b;
          background: #f7f9f6;
          font-family: Arial, Helvetica, sans-serif;
        }

        .reports-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 22px;
          margin-bottom: 30px;
          padding-bottom: 25px;
          border-bottom: 1px solid #e3eae2;
        }

        .reports-eyebrow {
          color: #66836c;
          font-size: 13px;
          font-weight: 750;
          letter-spacing: 1.7px;
          margin-bottom: 12px;
        }

        .reports-title {
          margin: 0;
          color: #17231b;
          font-size: clamp(32px, 3.5vw, 43px);
          line-height: 1.2;
          font-weight: 750;
          letter-spacing: -1px;
        }

        .reports-description {
          margin: 10px 0 0;
          color: #69766c;
          font-size: 16px;
          line-height: 1.7;
        }

        .reports-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .reports-button {
          border: 1px solid #244d35;
          border-radius: 9px;
          padding: 14px 19px;
          color: #244d35;
          background: #fff;
          font: inherit;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
        }

        .reports-button.primary {
          background: #244d35;
          color: #fff;
          border-color: #244d35;
        }

        .reports-button:hover { filter: brightness(.96); }
        .reports-button:disabled { opacity: .6; cursor: not-allowed; }

        .reports-period {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
          margin-bottom: 25px;
          padding: 22px 25px;
          border-radius: 13px;
          border: 1px solid #e2e9e1;
          background: #fff;
          box-shadow: 0 3px 12px rgba(25, 55, 34, .035);
        }

        .reports-period-title {
          color: #1b2a20;
          font-size: 17px;
          font-weight: 750;
        }

        .reports-period-description {
          color: #78847a;
          font-size: 14px;
          margin-top: 7px;
        }

        .reports-select {
          padding: 13px 16px;
          border: 1px solid #dce5dc;
          border-radius: 9px;
          background: #fff;
          color: #17231b;
          font: inherit;
          font-size: 15px;
          outline: none;
        }

        .reports-select:focus {
          border-color: #6c9874;
          box-shadow: 0 0 0 3px rgba(108, 152, 116, .12);
        }

        .report-metrics {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 25px;
        }

        .report-metric {
          min-width: 0;
          padding: 25px;
          border: 1px solid #e2e9e1;
          border-radius: 13px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(25, 55, 34, .035);
        }

        .report-metric-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          color: #69766c;
          font-size: 15px;
          font-weight: 600;
        }

        .report-metric-icon {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          border-radius: 12px;
          color: #315d3c;
          background: #e8f1e7;
          font-size: 22px;
        }

        .report-metric-value {
          color: #17231b;
          font-size: clamp(27px, 2.5vw, 36px);
          font-weight: 750;
          margin-top: 22px;
          letter-spacing: -.8px;
          overflow-wrap: anywhere;
        }

        .report-metric-description {
          margin: 10px 0 0;
          color: #78847a;
          font-size: 13px;
          line-height: 1.7;
        }

        .reports-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.55fr) minmax(300px, 1fr);
          gap: 20px;
          margin-bottom: 24px;
        }

        .reports-panel-title {
          color: #1b2a20;
          font-size: 21px;
          line-height: 1.35;
          font-weight: 750;
          margin: 0 0 9px;
        }

        .reports-panel-description {
          color: #78847a;
          font-size: 14px;
          line-height: 1.5;
          margin: 0 0 24px;
        }

        .reports-chart {
          display: flex;
          align-items: flex-end;
          gap: 12px;
          height: 250px;
          padding: 18px 4px 0;
          border-bottom: 1px solid #e5ece4;
          overflow-x: auto;
        }

        .reports-bar-column {
          flex: 1;
          min-width: 38px;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          gap: 9px;
        }

        .reports-bar {
          width: min(44px, 75%);
          min-height: 4px;
          border-radius: 7px 7px 0 0;
          background: linear-gradient(180deg, #7eaa82, #315d3c);
        }

        .reports-bar-label {
          color: #69766c;
          font-size: 12px;
          white-space: nowrap;
          padding-bottom: 9px;
        }

        .reports-bar-value {
          color: #315d3c;
          font-size: 12px;
          font-weight: 650;
          overflow-wrap: anywhere;
          text-align: center;
        }

        .reports-status-row { margin: 21px 0; }

        .reports-status-label {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #465248;
          font-size: 14px;
          margin-bottom: 10px;
        }

        .reports-progress {
          height: 9px;
          overflow: hidden;
          border-radius: 20px;
          background: #edf2ec;
        }

        .reports-progress-fill {
          height: 100%;
          border-radius: 20px;
          background: #6c9874;
        }

        .reports-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 520px;
        }

        .reports-table th {
          color: #68766b;
          background: #f7f9f6;
          text-align: left;
          font-size: 13px;
          font-weight: 750;
          padding: 16px 14px;
          border-bottom: 1px solid #e8eee7;
        }

        .reports-table td {
          color: #465248;
          font-size: 15px;
          padding: 17px 14px;
          line-height: 1.5;
          border-bottom: 1px solid #edf1ec;
        }

        .reports-table tbody tr:hover { background: #f8fbf7; }
        .reports-table-wrap { overflow-x: auto; }

        .reports-alert {
          margin-bottom: 20px;
          padding: 16px 18px;
          border: 1px solid #f2d2cd;
          border-radius: 10px;
          color: #a52f2f;
          background: #fff1ef;
          font-size: 15px;
          line-height: 1.6;
        }

        .reports-panel {
          min-width: 0;
          background: #fff;
          border: 1px solid #e2e9e1;
          border-radius: 14px;
          padding: 26px;
          box-shadow: 0 3px 12px rgba(25, 55, 34, .035);
        }

        @media (max-width: 1050px) {
          .report-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .reports-content-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 600px) {
          .reports-page { padding: 22px 16px; }
          .reports-header { align-items: flex-start; }
          .reports-actions { width: 100%; }
          .reports-actions button { flex: 1; }
          .reports-period { align-items: flex-start; flex-direction: column; }
          .reports-select { width: 100%; }
          .report-metrics { gap: 12px; }
          .report-metric { padding: 18px; }
          .reports-panel { padding: 19px; }
        }

        @media (max-width: 390px) {
          .report-metrics { grid-template-columns: 1fr; }
        }
      `}</style>
<header className="reports-header">
        <div>
          <div className="reports-eyebrow">STORE PERFORMANCE</div>
          <h1 className="reports-title">Reports &amp; Analytics</h1>
          <p className="reports-description">
            Understand sales, monitor orders, and discover your best-selling products.
          </p>
        </div>

        <div className="reports-actions">
          <button
            type="button"
            className="reports-button"
            onClick={() => void loadReports()}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
          <button
            type="button"
            className="reports-button primary"
            onClick={exportCSV}
            disabled={loading}
          >
            ↓ Export CSV
          </button>
        </div>
      </header>

      {error && (
        <div className="reports-alert" role="alert">
          {error}
        </div>
      )}

      <section className="reports-period">
        <div>
          <div className="reports-period-title">Performance overview</div>
          <div className="reports-period-description">
            Select a period to update the report.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
          <label htmlFor="report-period" style={{ color: "#69766c", fontSize: 12 }}>
            Report period
          </label>
          <select
            id="report-period"
            className="reports-select"
            value={period}
            onChange={(event) => setPeriod(event.target.value as Period)}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>
      </section>

      {loading ? (
        <section style={{ ...{ background: PANEL, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 } }}>
          Loading reports...
        </section>
      ) : (
        <>
          <section className="report-metrics">
            <MetricCard
              title="Order Total Value"
              value={formatCurrency(metrics.totalSales)}
              description="Excludes cancelled orders"
              icon="₹"
            />
            <MetricCard
              title="Total Orders"
              value={metrics.totalOrders}
              description="Orders in the selected period"
              icon="▤"
            />
            <MetricCard
              title="Average Order Value"
              value={formatCurrency(metrics.averageOrderValue)}
              description="Based on non-cancelled orders"
              icon="↗"
            />
            <MetricCard
              title="Delivered Orders"
              value={metrics.delivered}
              description={`${
                metrics.totalOrders
                  ? Math.round((metrics.delivered / metrics.totalOrders) * 100)
                  : 0
              }% of selected orders`}
              icon="✓"
            />
          </section>

          <section className="reports-content-grid">
            <div style={panelStyle}>
              <h2 className="reports-panel-title">Sales Overview</h2>
              <p className="reports-panel-description">
                Order revenue by creation date · Selected period
              </p>

              {metrics.salesByDate.length === 0 ? (
                <p style={{ color: "#78847a", fontSize: 13 }}>
                  No sales data is available for this period.
                </p>
              ) : (
                <div className="reports-chart" aria-label="Sales overview chart">
                  {metrics.salesByDate.map(([date, sales]) => (
                    <div className="reports-bar-column" key={date}>
                      <div className="reports-bar-value">
                        {Math.round(sales).toLocaleString("en-IN")}
                      </div>
                      <div
                        className="reports-bar"
                        title={`${date}: ${formatCurrency(sales)}`}
                        style={{
                          height: `${Math.max(3, (sales / maxSales) * 70)}%`,
                        }}
                      />
                      <div className="reports-bar-label">{date}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={panelStyle}>
              <h2 className="reports-panel-title">Orders by Status</h2>
              <p className="reports-panel-description">
                Current status of orders in this period
              </p>

              {Object.entries(metrics.statusCounts).length === 0 ? (
                <p style={{ color: "#78847a", fontSize: 13 }}>
                  No orders found for this period.
                </p>
              ) : (
                Object.entries(metrics.statusCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([status, count]) => (
                    <div className="reports-status-row" key={status}>
                      <div className="reports-status-label">
                        <span>{status}</span>
                        <span>
                          {count} {count === 1 ? "order" : "orders"}
                        </span>
                      </div>
                      <div className="reports-progress">
                        <div
                          className="reports-progress-fill"
                          style={{
                            width: `${
                              metrics.totalOrders
                                ? (count / metrics.totalOrders) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
              )}
            </div>
          </section>

          <section style={panelStyle}>
            <h2 className="reports-panel-title">Top Products by Quantity</h2>
            <p className="reports-panel-description">
              Best-selling products in the selected period
            </p>

            {metrics.topProducts.length === 0 ? (
              <p style={{ color: "#78847a", fontSize: 13 }}>
                No product sales are available for this period.
              </p>
            ) : (
              <div className="reports-table-wrap">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity Sold</th>
                      <th>Item Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.topProducts.map(([name, product]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td>{product.quantity}</td>
                        <td>{formatCurrency(product.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section style={{ ...panelStyle, marginTop: 22 }}>
            <h2 className="reports-panel-title">Order Summary</h2>
            <p className="reports-panel-description">
              {metrics.totalOrders} orders in the selected period
            </p>

            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Order Date</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                      <td>{labelStatus(order.status)}</td>
                      <td>
                        {formatCurrency(
                          numberValue(order.total_amount ?? order.total),
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
