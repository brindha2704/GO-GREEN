
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Product = {
  id: string | number;
  name: string;
  category?: string;
  price?: number | string;
  stock?: number | string;
  image?: string;
  is_active?: boolean;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const stockValue = (value: unknown) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

async function readResponseBody(response: Response): Promise<unknown | null> {
  const text = await response.text();
  if (!text.trim()) return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`The API returned invalid JSON (HTTP ${response.status}).`);
  }
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === "object" && data !== null) {
    if ("message" in data && typeof data.message === "string") return data.message;
    if ("error" in data && typeof data.error === "string") return data.error;
  }
  return fallback;
}

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [stockInputs, setStockInputs] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Use the products API once. The previous code called two endpoints
      // and parsed the first response before checking whether it contained JSON.
      const response = await fetch("/api/admin/products", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const data = await readResponseBody(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, `Unable to load inventory (HTTP ${response.status}).`));
      }

      if (data === null) {
        throw new Error("The products API returned an empty response.");
      }

      const payload = data as {
        products?: Product[];
        inventory?: Product[];
        data?: Product[];
      } | Product[];

      const list: Product[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload.products)
          ? payload.products
          : Array.isArray(payload.inventory)
            ? payload.inventory
            : Array.isArray(payload.data)
              ? payload.data
              : [];

      setProducts(list);

      setStockInputs(
        Object.fromEntries(
          list.map((product) => [
            String(product.id),
            String(stockValue(product.stock)),
          ]),
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading inventory.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return products;

    return products.filter((product) =>
      [
        product.name,
        product.category,
        product.id,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query),
      ),
    );
  }, [products, search]);

  const totalUnits = products.reduce(
    (sum, product) => sum + stockValue(product.stock),
    0,
  );

  const lowStock = products.filter((product) => {
    const stock = stockValue(product.stock);
    return stock >= 1 && stock <= 5;
  }).length;

  const outOfStock = products.filter(
    (product) => stockValue(product.stock) <= 0,
  ).length;

  async function saveStock(product: Product) {
    const id = String(product.id);
    const input = stockInputs[id];

    if (input === undefined || input.trim() === "") {
      setError(`Enter a stock quantity for ${product.name}.`);
      setSuccess("");
      return;
    }

    const newStock = Number(input);

    if (!Number.isInteger(newStock) || newStock < 0) {
      setError("Stock must be a whole number greater than or equal to zero.");
      setSuccess("");
      return;
    }

    setSavingId(product.id);
    setError("");
    setSuccess("");

    try {
      // Uses the existing admin product update endpoint.
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stock: newStock }),
        },
      );

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const data = await readResponseBody(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, `Unable to update stock (HTTP ${response.status}).`),
        );
      }

      setProducts((previous) =>
        previous.map((item) =>
          String(item.id) === id
            ? { ...item, stock: newStock }
            : item,
        ),
      );

      setSuccess(`Stock updated for ${product.name}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating stock.",
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="inventory-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');

        * { box-sizing: border-box; }

        .inventory-page {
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

        .inventory-brand {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 25px;
        }

        .inventory-logo {
          width: 55px;
          height: 55px;
          padding: 5px;
          object-fit: contain;
          border-radius: 12px;
          background: #10462d;
          border: 1px solid rgba(228,197,110,.28);
          flex-shrink: 0;
        }

        .inventory-brand-name {
          color: #f4f5ee;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .inventory-brand-subtitle {
          color: #e4c56e;
          font-size: 10px;
          letter-spacing: 1.6px;
          margin-top: 5px;
        }

        .inventory-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 26px;
        }

        .inventory-title {
          margin: 0;
          color: #e4c56e;
          font-size: clamp(27px,3vw,35px);
          font-weight: 800;
          letter-spacing: -.8px;
        }

        .inventory-description {
          margin: 9px 0 0;
          color: #bdcabe;
          font-size: 14px;
          line-height: 1.7;
        }

        .inventory-button {
          padding: 12px 18px;
          border: 1px solid #e4c56e;
          border-radius: 10px;
          background: #e4c56e;
          color: #061810;
          font-family: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .inventory-button:hover { filter: brightness(1.08); }
        .inventory-button:disabled { opacity: .6; cursor: not-allowed; }

        .inventory-stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 17px;
          margin-bottom: 23px;
        }

        .inventory-stat {
          min-width: 0;
          padding: 21px;
          border: 1px solid rgba(132,173,139,.24);
          border-radius: 15px;
          background: rgba(4,29,18,.92);
          backdrop-filter: blur(9px);
        }

        .inventory-stat-label {
          color: #c8d5ca;
          font-size: 13px;
        }

        .inventory-stat-value {
          color: #f4f5ee;
          font-size: 29px;
          font-weight: 800;
          margin-top: 13px;
        }

        .inventory-panel {
          padding: 22px;
          border: 1px solid rgba(132,173,139,.24);
          border-radius: 16px;
          background: rgba(4,29,18,.93);
          backdrop-filter: blur(9px);
        }

        .inventory-search {
          width: 100%;
          padding: 13px 15px;
          margin-bottom: 22px;
          border: 1px solid #294b37;
          border-radius: 10px;
          background: rgba(2,20,12,.9);
          color: #f1f4ed;
          font-family: inherit;
          font-size: 13px;
          outline: none;
        }

        .inventory-search:focus,
        .inventory-stock-input:focus { border-color: #e4c56e; }

        .inventory-search::placeholder { color: #91a597; }

        .inventory-table-wrap { overflow-x: auto; }

        .inventory-table {
          width: 100%;
          min-width: 850px;
          border-collapse: collapse;
        }

        .inventory-table th {
          padding: 15px 13px;
          text-align: left;
          color: #e4c56e;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          border-bottom: 1px solid rgba(132,173,139,.3);
        }

        .inventory-table td {
          padding: 14px 13px;
          color: #e8eee8;
          font-size: 13px;
          border-bottom: 1px solid rgba(132,173,139,.16);
          vertical-align: middle;
        }

        .inventory-table tbody tr:hover {
          background: rgba(228,197,110,.035);
        }

        .inventory-product {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 200px;
        }

        .inventory-product-image {
          width: 52px;
          height: 48px;
          object-fit: contain;
          border-radius: 10px;
          background: #fff;
          padding: 3px;
          flex-shrink: 0;
        }

        .inventory-product-name {
          color: #f4f5ee;
          font-size: 13px;
          font-weight: 700;
        }

        .inventory-product-id {
          margin-top: 5px;
          color: #91a597;
          font-size: 11px;
        }

        .inventory-stock-input {
          width: 90px;
          padding: 11px;
          border: 1px solid #294b37;
          border-radius: 9px;
          background: #03180f;
          color: #f1f4ed;
          font-family: inherit;
          font-size: 13px;
          outline: none;
        }

        .inventory-stock-status {
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }

        .inventory-stock-status.in { color: #a8e9bd; }
        .inventory-stock-status.low { color: #e4c56e; }
        .inventory-stock-status.out { color: #ff9d91; }

        .inventory-row-button {
          padding: 10px 14px;
          border: 1px solid #e4c56e;
          border-radius: 9px;
          background: #e4c56e;
          color: #061810;
          font-family: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
        }

        .inventory-row-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .inventory-message {
          padding: 13px 15px;
          margin-bottom: 18px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.6;
        }

        .inventory-error {
          color: #ffc4ba;
          background: rgba(100,27,27,.3);
          border: 1px solid rgba(255,120,110,.35);
        }

        .inventory-success {
          color: #c5f2d0;
          background: rgba(27,100,54,.22);
          border: 1px solid rgba(120,220,145,.3);
        }

        .inventory-empty {
          padding: 40px 15px;
          text-align: center;
          color: #aebfb1;
          font-size: 13px;
        }

        @media (max-width: 1000px) {
          .inventory-stats { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }

        @media (max-width: 600px) {
          .inventory-page {
            padding: 17px;
            background-attachment: scroll;
          }

          .inventory-header { align-items: flex-start; }
          .inventory-header .inventory-button { width: 100%; }
          .inventory-panel { padding: 13px; }
        }

        @media (max-width: 390px) {
          .inventory-stats { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="inventory-brand">
        <img
          src="/images/logo.png.jpeg"
          alt="GO-GREEN logo"
          className="inventory-logo"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
        <div>
          <div className="inventory-brand-name">GO-GREEN</div>
          <div className="inventory-brand-subtitle">ADMIN PANEL</div>
        </div>
      </div>

      <header className="inventory-header">
        <div>
          <h1 className="inventory-title">Inventory Management</h1>
          <p className="inventory-description">
            Monitor product availability and update stock quantities.
          </p>
        </div>

        <button
          type="button"
          className="inventory-button"
          onClick={() => void loadInventory()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="inventory-message inventory-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="inventory-message inventory-success" role="status">
          {success}
        </div>
      )}

      <section className="inventory-stats">
        <div className="inventory-stat">
          <div className="inventory-stat-label">Total Products</div>
          <div className="inventory-stat-value">{products.length}</div>
        </div>

        <div className="inventory-stat">
          <div className="inventory-stat-label">Total Units in Stock</div>
          <div className="inventory-stat-value">{totalUnits}</div>
        </div>

        <div className="inventory-stat">
          <div className="inventory-stat-label">Low Stock (1–5)</div>
          <div className="inventory-stat-value">{lowStock}</div>
        </div>

        <div className="inventory-stat">
          <div className="inventory-stat-label">Out of Stock</div>
          <div className="inventory-stat-value">{outOfStock}</div>
        </div>
      </section>

      <section className="inventory-panel">
        <input
          type="search"
          className="inventory-search"
          placeholder="Search by product name, category or ID..."
          aria-label="Search inventory"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {loading ? (
          <div className="inventory-empty">Loading inventory...</div>
        ) : (
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Current Stock</th>
                  <th>New Stock</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const stock = stockValue(product.stock);
                  const statusClass =
                    stock <= 0 ? "out" : stock <= 5 ? "low" : "in";
                  const statusText =
                    stock <= 0
                      ? "Out of stock"
                      : stock <= 5
                        ? "Low stock"
                        : "In stock";

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="inventory-product">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="inventory-product-image"
                              onError={(event) => {
                                event.currentTarget.style.visibility = "hidden";
                              }}
                            />
                          ) : (
                            <div className="inventory-product-image" />
                          )}

                          <div>
                            <div className="inventory-product-name">
                              {product.name}
                            </div>
                            <div className="inventory-product-id">
                              ID: {product.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>{product.category || "—"}</td>
                      <td>{money(stockValue(product.price))}</td>
                      <td>{stock}</td>

                      <td>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          className="inventory-stock-input"
                          value={stockInputs[String(product.id)] ?? ""}
                          aria-label={`New stock for ${product.name}`}
                          onChange={(event) =>
                            setStockInputs((previous) => ({
                              ...previous,
                              [String(product.id)]: event.target.value,
                            }))
                          }
                        />
                      </td>

                      <td>
                        <span className={`inventory-stock-status ${statusClass}`}>
                          {statusText}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="inventory-row-button"
                          disabled={savingId !== null}
                          onClick={() => void saveStock(product)}
                        >
                          {savingId === product.id
                            ? "Saving..."
                            : "Save Stock"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredProducts.length === 0 && (
              <div className="inventory-empty">
                {search
                  ? "No products match your search."
                  : "No products found in inventory."}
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
        GO-GREEN SHOP · Inventory Management
      </footer>
    </main>
  );
}
