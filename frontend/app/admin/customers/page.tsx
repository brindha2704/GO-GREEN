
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
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');

        * { box-sizing: border-box; }

        .customers-page {
          min-height: 100vh;
          padding: 30px;
          color: #f1f4ed;
          font-family: 'Manrope', Arial, sans-serif;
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
        }

        .customers-brand {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 26px;
        }

        .customers-logo {
          width: 55px;
          height: 55px;
          padding: 5px;
          object-fit: contain;
          border-radius: 12px;
          background: #10462d;
          border: 1px solid rgba(228,197,110,.28);
          flex-shrink: 0;
        }

        .customers-brand-name {
          color: #f4f5ee;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .customers-brand-subtitle {
          color: #e4c56e;
          font-size: 10px;
          letter-spacing: 1.6px;
          margin-top: 5px;
        }

        .customers-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 27px;
        }

        .customers-eyebrow {
          color: #e4c56e;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
          margin-bottom: 10px;
        }

        .customers-title {
          margin: 0;
          color: #e4c56e;
          font-size: clamp(27px,3vw,36px);
          font-weight: 800;
          letter-spacing: -.8px;
        }

        .customers-description {
          margin: 9px 0 0;
          color: #bdcabe;
          font-size: 14px;
          line-height: 1.7;
        }

        .customers-button {
          padding: 13px 19px;
          border: 1px solid #e4c56e;
          border-radius: 10px;
          background: #e4c56e;
          color: #061810;
          font-family: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .customers-button:hover { filter: brightness(1.08); }
        .customers-button:disabled { opacity: .6; cursor: not-allowed; }

        .customers-summary {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 17px;
          margin-bottom: 23px;
        }

        .customers-card {
          min-width: 0;
          padding: 22px;
          border: 1px solid rgba(132,173,139,.24);
          border-radius: 16px;
          background: rgba(4,29,18,.92);
          backdrop-filter: blur(9px);
        }

        .customers-card-label {
          color: #c8d5ca;
          font-size: 13px;
        }

        .customers-card-value {
          color: #f4f5ee;
          font-size: 31px;
          font-weight: 800;
          margin-top: 12px;
        }

        .customers-card-detail {
          color: #91a597;
          font-size: 12px;
          line-height: 1.7;
          margin-top: 7px;
        }

        .customers-directory {
          overflow: hidden;
          padding: 0;
          border: 1px solid rgba(132,173,139,.24);
          border-radius: 16px;
          background: rgba(4,29,18,.93);
          backdrop-filter: blur(9px);
        }

        .customers-directory-header {
          padding: 22px;
          border-bottom: 1px solid rgba(132,173,139,.18);
        }

        .customers-section-title {
          margin: 0;
          color: #e4c56e;
          font-size: 17px;
          font-weight: 800;
        }

        .customers-section-description {
          color: #91a597;
          font-size: 12px;
          margin: 7px 0 0;
        }

        .customers-search-area {
          padding: 17px 22px;
        }

        .customers-search {
          width: 100%;
          padding: 13px 15px;
          border: 1px solid #294b37;
          border-radius: 10px;
          background: rgba(2,20,12,.9);
          color: #f1f4ed;
          font-family: inherit;
          font-size: 13px;
          outline: none;
        }

        .customers-search:focus { border-color: #e4c56e; }
        .customers-search::placeholder { color: #91a597; }

        .customers-table-wrap { overflow-x: auto; }

        .customers-table {
          width: 100%;
          min-width: 760px;
          border-collapse: collapse;
        }

        .customers-table th {
          padding: 15px 20px;
          color: #e4c56e;
          background: rgba(2,20,12,.5);
          text-align: left;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
          border-bottom: 1px solid rgba(132,173,139,.25);
        }

        .customers-table td {
          padding: 17px 20px;
          color: #e1e9e1;
          font-size: 12px;
          line-height: 1.6;
          border-bottom: 1px solid rgba(132,173,139,.15);
          vertical-align: middle;
          overflow-wrap: anywhere;
        }

        .customers-table tbody tr:hover {
          background: rgba(228,197,110,.035);
        }

        .customer-name-cell {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 170px;
        }

        .customer-avatar {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border-radius: 12px;
          background: rgba(228,197,110,.12);
          border: 1px solid rgba(228,197,110,.25);
          color: #e4c56e;
          font-size: 14px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .customer-name {
          color: #f4f5ee;
          font-size: 12px;
          font-weight: 800;
        }

        .customer-id {
          color: #91a597;
          font-size: 10px;
          margin-top: 3px;
        }

        .customers-empty {
          padding: 44px 20px;
          color: #aebfb1;
          text-align: center;
          font-size: 13px;
        }

        .customers-error {
          padding: 14px;
          margin-bottom: 20px;
          border-radius: 10px;
          color: #ffc4ba;
          background: rgba(100,27,27,.3);
          border: 1px solid rgba(255,120,110,.35);
          font-size: 13px;
        }

        @media (max-width: 650px) {
          .customers-page {
            padding: 18px;
            background-attachment: scroll;
          }

          .customers-summary { grid-template-columns: 1fr; }
          .customers-header { align-items: flex-start; }
          .customers-header .customers-button { width: 100%; }
          .customers-directory-header { padding: 17px; }
          .customers-search-area { padding: 13px 17px; }
        }
      `}</style>

      <div className="customers-brand">
        <img
          src="/images/logo.png.jpeg"
          alt="GO-GREEN logo"
          className="customers-logo"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
        <div>
          <div className="customers-brand-name">GO-GREEN</div>
          <div className="customers-brand-subtitle">ADMIN PANEL</div>
        </div>
      </div>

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
              color: "#e4c56e",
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

      <footer
        style={{
          padding: "24px 0 5px",
          textAlign: "center",
          color: "#819787",
          fontSize: 11,
        }}
      >
        GO-GREEN SHOP · Customer Directory
      </footer>
    </main>
  );
}
