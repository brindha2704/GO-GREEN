
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Payment = {
  id?: string | number;
  payment_id?: string;
  order_id?: string;
  method?: string;
  payment_method?: string;
  amount?: number | string;
  status?: string;
  transaction_id?: string;
  created_at?: string;
};

type Order = {
  id: string | number;
  total_amount?: number | string;
  total?: number | string;
  status?: string;
  created_at?: string;
  payments?: Payment[];
};

type PaymentRow = {
  id: string;
  orderId: string;
  method: string;
  amount: number;
  status: string;
  transactionId: string;
  date: string;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const amountValue = (value: unknown) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const dateValue = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
      });
};

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = useCallback(async () => {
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
        throw new Error(data.message || "Unable to load payment records.");
      }

      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading payments.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const paymentRows = useMemo<PaymentRow[]>(() => {
    const rows: PaymentRow[] = [];

    orders.forEach((order) => {
      const payments = Array.isArray(order.payments) ? order.payments : [];
      const orderAmount = amountValue(order.total_amount ?? order.total);

      if (payments.length > 0) {
        payments.forEach((payment, index) => {
          rows.push({
            id: String(
              payment.id ??
                payment.payment_id ??
                `${order.id}-payment-${index}`,
            ),
            orderId: String(payment.order_id ?? order.id),
            method:
              payment.method ??
              payment.payment_method ??
              "—",
            amount: amountValue(payment.amount ?? orderAmount),
            status: payment.status || "pending",
            transactionId: payment.transaction_id || "—",
            date: payment.created_at || order.created_at || "",
          });
        });
      } else {
        rows.push({
          id: `order-${order.id}`,
          orderId: String(order.id),
          method: "—",
          amount: orderAmount,
          status: "No payment record",
          transactionId: "—",
          date: order.created_at || "",
        });
      }
    });

    return rows;
  }, [orders]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return paymentRows.filter((row) => {
      const matchesSearch =
        !query ||
        [
          row.id,
          row.orderId,
          row.method,
          row.status,
          row.transactionId,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "all" ||
        row.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [paymentRows, search, statusFilter]);

  const recordedPaidAmount = paymentRows.reduce((sum, row) => {
    return row.status.toLowerCase() === "paid"
      ? sum + row.amount
      : sum;
  }, 0);

  const uniqueStatuses = Array.from(
    new Set(paymentRows.map((row) => row.status)),
  );

  return (
    <main className="payments-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');

        * { box-sizing: border-box; }

        .payments-page {
          min-height: 100vh;
          padding: 30px;
          background-color: #061810;
          background-image:
            linear-gradient(
              110deg,
              rgba(3,22,13,.86),
              rgba(3,22,13,.80)
            ),
            url('/images/hero/Golden Coconut Palm Canopy.png');
          background-position: center;
          background-size: cover;
          background-attachment: fixed;
          color: #f1f4ed;
          font-family: 'Manrope', Arial, sans-serif;
        }

        .payments-brand {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 25px;
        }

        .payments-logo {
          width: 55px;
          height: 55px;
          padding: 5px;
          object-fit: contain;
          border-radius: 12px;
          background: #10462d;
          border: 1px solid rgba(228,197,110,.28);
          flex-shrink: 0;
        }

        .payments-brand-name {
          color: #f4f5ee;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .payments-brand-subtitle {
          color: #e4c56e;
          font-size: 10px;
          letter-spacing: 1.6px;
          margin-top: 5px;
        }

        .payments-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 26px;
        }

        .payments-title {
          margin: 0;
          color: #e4c56e;
          font-size: clamp(27px, 3vw, 35px);
          font-weight: 800;
          letter-spacing: -.8px;
        }

        .payments-description {
          margin: 9px 0 0;
          color: #bdcabe;
          font-size: 14px;
          line-height: 1.7;
        }

        .payments-button {
          padding: 13px 19px;
          border: 1px solid #e4c56e;
          border-radius: 10px;
          background: #e4c56e;
          color: #061810;
          font: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .payments-button:hover { filter: brightness(1.08); }
        .payments-button:disabled { opacity: .6; cursor: not-allowed; }

        .payments-stats {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 17px;
          margin-bottom: 23px;
        }

        .payments-stat {
          min-width: 0;
          padding: 21px;
          border: 1px solid rgba(132,173,139,.24);
          border-radius: 15px;
          background: rgba(4,29,18,.92);
          backdrop-filter: blur(9px);
        }

        .payments-stat-title {
          color: #c8d5ca;
          font-size: 13px;
        }

        .payments-stat-value {
          margin-top: 15px;
          color: #f4f5ee;
          font-size: 28px;
          font-weight: 800;
          letter-spacing: -.7px;
          overflow-wrap: anywhere;
        }

        .payments-panel {
          padding: 22px;
          border: 1px solid rgba(132,173,139,.24);
          border-radius: 16px;
          background: rgba(4,29,18,.92);
          backdrop-filter: blur(9px);
        }

        .payments-toolbar {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 22px;
        }

        .payments-search,
        .payments-filter {
          min-width: 0;
          padding: 13px;
          border: 1px solid #294b37;
          border-radius: 9px;
          background: rgba(2,20,12,.9);
          color: #f1f4ed;
          font-family: inherit;
          font-size: 13px;
        }

        .payments-search {
          flex: 1;
          width: 100%;
        }

        .payments-search::placeholder { color: #91a597; }

        .payments-table-wrap { overflow-x: auto; }

        .payments-table {
          width: 100%;
          min-width: 900px;
          border-collapse: collapse;
        }

        .payments-table th {
          padding: 16px 13px;
          text-align: left;
          color: #e4c56e;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          border-bottom: 1px solid rgba(132,173,139,.3);
        }

        .payments-table td {
          padding: 16px 13px;
          color: #e8eee8;
          font-size: 13px;
          line-height: 1.6;
          border-bottom: 1px solid rgba(132,173,139,.16);
          vertical-align: top;
          overflow-wrap: anywhere;
        }

        .payments-table tbody tr:hover {
          background: rgba(228,197,110,.035);
        }

        .payments-status {
          display: inline-block;
          padding: 5px 9px;
          border: 1px solid rgba(228,197,110,.3);
          border-radius: 20px;
          background: rgba(228,197,110,.08);
          color: #e4c56e;
          font-size: 11px;
          white-space: nowrap;
        }

        .payments-empty {
          padding: 42px 15px;
          text-align: center;
          color: #aebfb1;
          font-size: 13px;
        }

        .payments-error {
          padding: 14px;
          margin-bottom: 20px;
          color: #ffc4ba;
          background: rgba(100,27,27,.3);
          border: 1px solid rgba(255,120,110,.35);
          border-radius: 10px;
          font-size: 13px;
        }

        @media (max-width: 800px) {
          .payments-page { padding: 20px; }
          .payments-stats { grid-template-columns: 1fr; }
        }

        @media (max-width: 520px) {
          .payments-page {
            padding: 15px;
            background-attachment: scroll;
          }

          .payments-toolbar {
            flex-direction: column;
            align-items: stretch;
          }

          .payments-filter { width: 100%; }
          .payments-panel { padding: 13px; }
        }

        .payments-page {
          min-height: 100vh;
          width: 100%;
          padding: 38px clamp(18px, 4vw, 56px);
          background: #f7f9f6;
          color: #17231b;
          font-family: 'Manrope', Arial, sans-serif;
          background-image: none;
        }
        .payments-header { margin-bottom: 30px; align-items: center; }
        .payments-title {
          color: #17231b;
          font-size: clamp(32px, 3.4vw, 42px);
          letter-spacing: -1.2px;
        }
        .payments-description { color: #68766c; font-size: 16px; }
        .payments-button {
          padding: 14px 22px;
          border: 1px solid #244d35;
          border-radius: 10px;
          background: #244d35;
          color: #fff;
          font-size: 15px;
          font-weight: 700;
        }
        .payments-stats { gap: 20px; margin-bottom: 26px; }
        .payments-stat {
          padding: 25px;
          border: 1px solid #e3e9e2;
          border-radius: 16px;
          background: #fff;
          box-shadow: 0 5px 18px rgba(24, 48, 30, .045);
          backdrop-filter: none;
        }
        .payments-stat-title { color: #68766c; font-size: 15px; font-weight: 600; }
        .payments-stat-value {
          margin-top: 14px;
          color: #244d35;
          font-size: clamp(28px, 3vw, 36px);
          font-weight: 800;
        }
        .payments-panel {
          padding: clamp(18px, 2.5vw, 28px);
          border: 1px solid #e3e9e2;
          border-radius: 17px;
          background: #fff;
          box-shadow: 0 5px 18px rgba(24, 48, 30, .045);
          backdrop-filter: none;
        }
        .payments-toolbar { gap: 14px; margin-bottom: 24px; }
        .payments-search, .payments-filter {
          padding: 14px 15px;
          border: 1px solid #dce5dc;
          border-radius: 10px;
          background: #fbfcfa;
          color: #17231b;
          font-size: 15px;
          outline: none;
        }
        .payments-search:focus, .payments-filter:focus {
          border-color: #6c9874;
          box-shadow: 0 0 0 3px rgba(108, 152, 116, .13);
        }
        .payments-search::placeholder { color: #8a968c; }
        .payments-table { min-width: 940px; }
        .payments-table th {
          padding: 17px 14px;
          color: #315d3c;
          font-size: 14px;
          background: #f5f8f4;
          border-bottom: 1px solid #e1e9df;
        }
        .payments-table td {
          padding: 17px 14px;
          color: #344239;
          font-size: 14px;
          border-bottom: 1px solid #edf1ec;
        }
        .payments-table tbody tr:hover { background: #f8faf7; }
        .payments-status {
          padding: 6px 11px;
          border: 1px solid #dce9dc;
          border-radius: 20px;
          background: #eef5ed;
          color: #315d3c;
          font-size: 12px;
          font-weight: 700;
        }
        .payments-empty { color: #748177; font-size: 15px; }
        .payments-error {
          color: #a33d35;
          background: #fff4f2;
          border: 1px solid #f0d5d1;
          border-radius: 10px;
          font-size: 14px;
        }
        @media (max-width: 800px) {
          .payments-page { padding: 24px 18px; }
          .payments-stats { grid-template-columns: 1fr; }
        }
        @media (max-width: 520px) {
          .payments-page { padding: 18px 14px; }
          .payments-toolbar { flex-direction: column; align-items: stretch; }
          .payments-filter { width: 100%; }
          .payments-panel { padding: 15px; }
        }

      `}</style>

      <header className="payments-header">
        <div>
          <h1 className="payments-title">Payments</h1>
          <p className="payments-description">
            View payment records associated with your orders.
          </p>
        </div>

        <button
          type="button"
          className="payments-button"
          onClick={() => void loadPayments()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="payments-error" role="alert">
          {error}
        </div>
      )}

      <section className="payments-stats">
        <div className="payments-stat">
          <div className="payments-stat-title">Payment Rows</div>
          <div className="payments-stat-value">{paymentRows.length}</div>
        </div>

        <div className="payments-stat">
          <div className="payments-stat-title">Recorded Paid Amount</div>
          <div className="payments-stat-value">
            {money(recordedPaidAmount)}
          </div>
        </div>

        <div className="payments-stat">
          <div className="payments-stat-title">Orders</div>
          <div className="payments-stat-value">{orders.length}</div>
        </div>
      </section>

      <section className="payments-panel">
        <div className="payments-toolbar">
          <input
            className="payments-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order, payment or transaction ID..."
            aria-label="Search payment records"
          />

          <select
            className="payments-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by payment status"
          >
            <option value="all">All statuses</option>
            {uniqueStatuses.map((status) => (
              <option value={status} key={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="payments-empty">Loading payment records...</div>
        ) : (
          <div className="payments-table-wrap">
            <table className="payments-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Order ID</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Transaction ID</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredRows.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.id}</td>
                    <td>{payment.orderId}</td>
                    <td>{payment.method}</td>
                    <td>{money(payment.amount)}</td>
                    <td>
                      <span className="payments-status">
                        {payment.status}
                      </span>
                    </td>
                    <td>{payment.transactionId}</td>
                    <td>{dateValue(payment.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredRows.length === 0 && (
              <div className="payments-empty">
                No payment records match your search or status filter.
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
