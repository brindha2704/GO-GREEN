
"use client";

import { useCallback, useEffect, useState } from "react";

type Customer = {
  id?: string | number;
  name?: string;
  full_name?: string;
  username?: string;
  email?: string;
  phone?: string;
  address?: string;
  created_at?: string;
};

const formatDate = (value?: string) => {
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

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/customers", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load customers.");
      }

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data.customers)
          ? data.customers
          : [];

      setCustomers(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading customers.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = customers.filter((customer) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      customer.name,
      customer.full_name,
      customer.username,
      customer.email,
      customer.phone,
      customer.address,
      customer.id,
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query),
    );
  });

  return (
    <main className="customers-page">
      <style>{`
        * { box-sizing: border-box; }

        .customers-page {
          min-height: 100vh;
          width: 100%;
          padding: 38px clamp(22px, 4vw, 64px);
          color: #17231b;
          font-family: Arial, Helvetica, sans-serif;
          background: #f7f9f6;
        }

        .customers-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 30px;
        }

        .customers-eyebrow {
          color: #66836c;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 1.7px;
          margin-bottom: 10px;
        }

        .customers-title {
          margin: 0;
          color: #17231b;
          font-size: clamp(30px, 3vw, 40px);
          font-weight: 750;
          letter-spacing: -1px;
        }

        .customers-description {
          margin: 9px 0 0;
          color: #69766c;
          font-size: 15px;
          line-height: 1.6;
        }

        .customers-button {
          padding: 13px 19px;
          border: 1px solid #244d35;
          border-radius: 9px;
          background: #244d35;
          color: #fff;
          font-family: inherit;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
        }

        .customers-button:hover { background: #193d29; }
        .customers-button:disabled { opacity: .6; cursor: not-allowed; }

        .customers-summary {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 25px;
        }

        .customers-card {
          min-width: 0;
          padding: 25px;
          border: 1px solid #e2e9e1;
          border-radius: 13px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(25, 55, 34, .035);
        }

        .customers-card-label {
          color: #69766c;
          font-size: 14px;
          font-weight: 600;
        }

        .customers-card-value {
          color: #17231b;
          font-size: 34px;
          font-weight: 750;
          margin-top: 12px;
        }

        .customers-card-detail {
          color: #7b877d;
          font-size: 13px;
          line-height: 1.6;
          margin-top: 8px;
        }

        .customers-directory {
          overflow: hidden;
          border: 1px solid #e2e9e1;
          border-radius: 13px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(25, 55, 34, .035);
        }

        .customers-directory-header {
          padding: 24px 26px;
          border-bottom: 1px solid #edf1ec;
        }

        .customers-section-title {
          margin: 0;
          color: #17231b;
          font-size: 20px;
          font-weight: 750;
        }

        .customers-section-description {
          color: #7b877d;
          font-size: 14px;
          margin: 7px 0 0;
        }

        .customers-search-area { padding: 20px 26px; }

        .customers-search {
          width: 100%;
          max-width: 440px;
          padding: 14px 16px;
          border: 1px solid #dce5dc;
          border-radius: 9px;
          background: #fff;
          color: #17231b;
          font-family: inherit;
          font-size: 14px;
          outline: none;
        }

        .customers-search:focus {
          border-color: #6c9874;
          box-shadow: 0 0 0 3px rgba(108, 152, 116, .12);
        }
        .customers-search::placeholder { color: #9aa49b; }

        .customers-table-wrap { overflow-x: auto; }

        .customers-table {
          width: 100%;
          min-width: 760px;
          border-collapse: collapse;
        }

        .customers-table th {
          padding: 16px 22px;
          color: #68766b;
          background: #f7f9f6;
          text-align: left;
          font-size: 12px;
          font-weight: 750;
          letter-spacing: .5px;
          white-space: nowrap;
          border-bottom: 1px solid #e8eee7;
        }

        .customers-table td {
          padding: 18px 22px;
          color: #465248;
          font-size: 14px;
          line-height: 1.6;
          border-bottom: 1px solid #edf1ec;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }

        .customers-table tbody tr:hover { background: #f8fbf7; }

        .customer-name-cell {
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 180px;
        }

        .customer-avatar {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #e8f1e7;
          border: 1px solid #d8e7d6;
          color: #315d3c;
          font-size: 15px;
          font-weight: 750;
          text-transform: uppercase;
        }

        .customer-name {
          color: #1d2a20;
          font-size: 14px;
          font-weight: 700;
        }

        .customer-id {
          color: #89958b;
          font-size: 12px;
          margin-top: 3px;
        }

        .customers-empty {
          padding: 48px 20px;
          color: #778379;
          text-align: center;
          font-size: 14px;
        }

        .customers-error {
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 9px;
          color: #a52f2f;
          background: #fff1ef;
          border: 1px solid #f2d2cd;
          font-size: 14px;
        }

        @media (max-width: 650px) {
          .customers-page { padding: 22px 16px; }
          .customers-summary { grid-template-columns: 1fr; }
          .customers-header { align-items: flex-start; }
          .customers-header .customers-button { width: 100%; }
          .customers-directory-header { padding: 19px; }
          .customers-search-area { padding: 16px 19px; }
        }
      `}</style>
<header className="customers-header">
        <div>
          <div className="customers-eyebrow">STORE MANAGEMENT</div>
          <h1 className="customers-title">Customers</h1>
          <p className="customers-description">
            View customer accounts and contact details.
          </p>
        </div>

        <button
          type="button"
          className="customers-button"
          onClick={() => void loadCustomers()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Customers"}
        </button>
      </header>

      {error && (
        <div className="customers-error" role="alert">
          {error}
        </div>
      )}

      <section className="customers-summary">
        <div className="customers-card">
          <div className="customers-card-label">Customers Loaded</div>
          <div className="customers-card-value">{customers.length}</div>
          <div className="customers-card-detail">
            Registered customer accounts returned by your API.
          </div>
        </div>

        <div className="customers-card">
          <div className="customers-card-label">Customer Directory</div>
          <div
            style={{
              color: "#315d3c",
              fontSize: 16,
              fontWeight: 800,
              marginTop: 12,
            }}
          >
            GO-GREEN SHOP
          </div>
          <div className="customers-card-detail">
            Search customer accounts and contact information.
          </div>
        </div>
      </section>

      <section className="customers-directory">
        <div className="customers-directory-header">
          <h2 className="customers-section-title">Registered Customers</h2>
          <p className="customers-section-description">
            Customer details available in your database.
          </p>
        </div>

        <div className="customers-search-area">
          <input
            type="search"
            className="customers-search"
            placeholder="Search name, email, phone or address..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search customers"
          />
        </div>

        {loading ? (
          <div className="customers-empty">Loading customers...</div>
        ) : (
          <div className="customers-table-wrap">
            <table className="customers-table">
              <thead>
                <tr>
                  <th>CUSTOMER</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>ADDRESS</th>
                  <th>JOINED</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer, index) => {
                  const name =
                    customer.name ||
                    customer.full_name ||
                    customer.username ||
                    "Customer";

                  return (
                    <tr key={customer.id ?? `${customer.email}-${index}`}>
                      <td>
                        <div className="customer-name-cell">
                          <div className="customer-avatar">
                            {name.charAt(0)}
                          </div>
                          <div>
                            <div className="customer-name">{name}</div>
                            <div className="customer-id">
                              ID: {customer.id ?? "—"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>{customer.email || "—"}</td>
                      <td>{customer.phone || "—"}</td>
                      <td>{customer.address || "—"}</td>
                      <td>{formatDate(customer.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredCustomers.length === 0 && (
              <div className="customers-empty">
                {search
                  ? "No customers match your search."
                  : "No customer records found."}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
