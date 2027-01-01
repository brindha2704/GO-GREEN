
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Review = {
  id: string | number;
  customer_name?: string;
  customer?: string;
  product_name?: string;
  product?: string;
  rating?: number | string;
  comment?: string;
  review?: string;
  status?: string;
  created_at?: string;
  email?: string;
};

type Enquiry = {
  id: string | number;
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  status?: string;
  created_at?: string;
};

type Tab = "reviews" | "enquiries";

const GOLD = "#315d3c";
const BORDER = "#e3e9e2";

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const titleCase = (value?: string) =>
  (value || "pending")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

function StatCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: number;
  detail: string;
  icon: string;
}) {
  return (
    <section className="review-stat">
      <div className="review-stat-top">
        <span>{title}</span>
        <span className="review-stat-icon">{icon}</span>
      </div>
      <div className="review-stat-value">{value}</div>
      <div className="review-stat-detail">{detail}</div>
    </section>
  );
}

export default function AdminReviewsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("reviews");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/reviews", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load reviews and enquiries.");
      }

      const data = await response.json();

      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredReviews = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return reviews;

    return reviews.filter((review) =>
      [
        review.customer_name,
        review.customer,
        review.product_name,
        review.product,
        review.comment,
        review.review,
        review.email,
        review.status,
      ].some((value) => String(value ?? "").toLowerCase().includes(query)),
    );
  }, [reviews, search]);

  const filteredEnquiries = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return enquiries;

    return enquiries.filter((enquiry) =>
      [
        enquiry.name,
        enquiry.email,
        enquiry.phone,
        enquiry.subject,
        enquiry.message,
        enquiry.status,
      ].some((value) => String(value ?? "").toLowerCase().includes(query)),
    );
  }, [enquiries, search]);

  const pendingReviews = reviews.filter((review) =>
    ["pending", "unapproved", "awaiting approval"].includes(
      (review.status || "pending").toLowerCase(),
    ),
  ).length;

  const pendingEnquiries = enquiries.filter((enquiry) =>
    ["pending", "new", "unanswered", "open"].includes(
      (enquiry.status || "pending").toLowerCase(),
    ),
  ).length;

  const currentCount =
    activeTab === "reviews"
      ? filteredReviews.length
      : filteredEnquiries.length;

  return (
    <main className="reviews-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');

        * {
          box-sizing: border-box;
        }

        .reviews-page {
          min-height: 100vh;
          padding: 30px;
          color: #f1f4ed;
          font-family: 'Manrope', Arial, sans-serif;
          background-color: #061810;
          background-image:
            linear-gradient(
              110deg,
              rgba(3, 22, 13, .86),
              rgba(3, 22, 13, .79)
            ),
            url('/images/hero/Golden Coconut Palm Canopy.png');
          background-position: center;
          background-size: cover;
          background-attachment: fixed;
        }

        .reviews-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 30px;
        }

        .reviews-brand {
          display: flex;
          align-items: center;
          gap: 15px;
          min-width: 0;
        }

        .reviews-logo {
          width: 58px;
          height: 58px;
          flex-shrink: 0;
          object-fit: contain;
          padding: 5px;
          border-radius: 12px;
          background: #10462d;
          border: 1px solid rgba(228,197,110,.25);
        }

        .reviews-brand-name {
          color: #f4f5ee;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .reviews-brand-subtitle {
          color: #e4c56e;
          font-size: 10px;
          letter-spacing: 1.7px;
          margin-top: 5px;
        }

        .reviews-eyebrow {
          color: #e4c56e;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin-bottom: 9px;
        }

        .reviews-title {
          margin: 0;
          color: #f4f5ee;
          font-size: clamp(26px, 3vw, 34px);
          font-weight: 800;
          letter-spacing: -1px;
        }

        .reviews-subtitle {
          color: #bdcabe;
          font-size: 14px;
          line-height: 1.7;
          margin: 9px 0 0;
        }

        .reviews-button {
          border: 1px solid #e4c56e;
          background: #e4c56e;
          color: #061810;
          border-radius: 10px;
          padding: 12px 19px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s ease;
        }

        .reviews-button:hover {
          background: #f1d989;
        }

        .reviews-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .reviews-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          margin-bottom: 23px;
        }

        .review-stat,
        .reviews-panel {
          background: rgba(4, 29, 18, .91);
          border: 1px solid ${BORDER};
          border-radius: 16px;
          box-shadow: 0 12px 30px rgba(0,0,0,.13);
          backdrop-filter: blur(9px);
        }

        .review-stat {
          min-width: 0;
          padding: 21px;
        }

        .review-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: #cfdbd0;
          font-size: 13px;
        }

        .review-stat-icon {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          border-radius: 12px;
          color: #e4c56e;
          background: rgba(228,197,110,.09);
          border: 1px solid rgba(228,197,110,.25);
          font-size: 20px;
        }

        .review-stat-value {
          color: #fffdf4;
          font-size: 31px;
          font-weight: 800;
          margin-top: 13px;
        }

        .review-stat-detail {
          color: #91a597;
          font-size: 11px;
          line-height: 1.6;
          margin-top: 7px;
        }

        .reviews-panel {
          padding: 22px;
        }

        .reviews-tabs {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .reviews-tab {
          padding: 12px 17px;
          border-radius: 10px;
          border: 1px solid rgba(132,173,139,.3);
          color: #f1f4ed;
          background: rgba(3,23,14,.9);
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .reviews-tab.active {
          background: #e4c56e;
          color: #061810;
          border-color: #e4c56e;
        }

        .reviews-search {
          display: block;
          width: 100%;
          min-width: 0;
          padding: 14px;
          margin-bottom: 20px;
          background: rgba(2,20,12,.87);
          color: #f1f4ed;
          border: 1px solid #294b37;
          border-radius: 10px;
          font-family: inherit;
          font-size: 13px;
        }

        .reviews-search::placeholder {
          color: #91a597;
        }

        .reviews-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .reviews-table {
          width: 100%;
          min-width: 700px;
          border-collapse: collapse;
        }

        .reviews-table th {
          padding: 15px 13px;
          text-align: left;
          color: #e4c56e;
          font-size: 12px;
          font-weight: 800;
          border-bottom: 1px solid rgba(132,173,139,.3);
          white-space: nowrap;
        }

        .reviews-table td {
          padding: 16px 13px;
          color: #e8eee8;
          font-size: 13px;
          line-height: 1.7;
          vertical-align: top;
          border-bottom: 1px solid rgba(132,173,139,.16);
          overflow-wrap: anywhere;
        }

        .reviews-table tbody tr:hover {
          background: rgba(228,197,110,.035);
        }

        .reviews-status {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          color: #e4c56e;
          background: rgba(228,197,110,.08);
          border: 1px solid rgba(228,197,110,.3);
          font-size: 11px;
          white-space: nowrap;
        }

        .reviews-empty {
          padding: 48px 15px;
          text-align: center;
          color: #c4d0c5;
          font-size: 13px;
        }

        .reviews-empty-icon {
          font-size: 30px;
          color: #e4c56e;
          margin-bottom: 13px;
        }

        .reviews-error {
          padding: 14px 16px;
          margin-bottom: 20px;
          border-radius: 10px;
          color: #ffc4ba;
          background: rgba(100,27,27,.3);
          border: 1px solid rgba(255,120,110,.35);
          font-size: 13px;
        }

        @media (max-width: 1050px) {
          .reviews-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .reviews-page {
            padding: 18px;
            background-attachment: scroll;
          }

          .reviews-header {
            align-items: flex-start;
          }

          .reviews-heading-block {
            width: 100%;
          }

          .reviews-panel {
            padding: 14px;
          }

          .review-stat {
            padding: 17px;
          }

          .reviews-header .reviews-button {
            width: 100%;
          }
        }

        @media (max-width: 400px) {
          .reviews-stats {
            grid-template-columns: 1fr;
          }

          .reviews-logo {
            width: 49px;
            height: 49px;
          }
        }

        .reviews-page {
          min-height: 100vh;
          width: 100%;
          padding: 38px clamp(18px, 4vw, 56px);
          color: #17231b;
          font-family: 'Manrope', Arial, sans-serif;
          background: #f7f9f6;
          background-image: none;
        }
        .reviews-header {
          align-items: center;
          margin-bottom: 30px;
        }
        .reviews-eyebrow {
          color: #52745a;
          font-size: 13px;
          letter-spacing: 1.2px;
          margin-bottom: 10px;
        }
        .reviews-title {
          color: #17231b;
          font-size: clamp(32px, 3.4vw, 42px);
          letter-spacing: -1.2px;
        }
        .reviews-subtitle { color: #68766c; font-size: 16px; }
        .reviews-button {
          border: 1px solid #244d35;
          background: #244d35;
          color: #fff;
          border-radius: 10px;
          padding: 14px 22px;
          font-size: 15px;
        }
        .reviews-button:hover { background: #315d3c; }
        .reviews-stats { gap: 20px; margin-bottom: 26px; }
        .review-stat, .reviews-panel {
          background: #fff;
          border: 1px solid #e3e9e2;
          border-radius: 16px;
          box-shadow: 0 5px 18px rgba(24, 48, 30, .045);
          backdrop-filter: none;
        }
        .review-stat { padding: 24px; }
        .review-stat-top {
          color: #68766c;
          font-size: 15px;
          font-weight: 600;
        }
        .review-stat-icon {
          width: 44px;
          height: 44px;
          color: #315d3c;
          background: #eef5ed;
          border: 1px solid #dce9dc;
          font-size: 21px;
        }
        .review-stat-value {
          color: #244d35;
          font-size: 35px;
          margin-top: 15px;
        }
        .review-stat-detail {
          color: #7a877d;
          font-size: 13px;
          margin-top: 8px;
        }
        .reviews-panel { padding: clamp(18px, 2.5vw, 28px); }
        .reviews-tabs { gap: 12px; margin-bottom: 22px; }
        .reviews-tab {
          padding: 13px 19px;
          border-radius: 10px;
          border: 1px solid #dce5dc;
          color: #425047;
          background: #fbfcfa;
          font-size: 15px;
          font-weight: 700;
        }
        .reviews-tab.active {
          background: #244d35;
          color: #fff;
          border-color: #244d35;
        }
        .reviews-search {
          padding: 15px 16px;
          margin-bottom: 22px;
          background: #fbfcfa;
          color: #17231b;
          border: 1px solid #dce5dc;
          border-radius: 10px;
          font-size: 15px;
          outline: none;
        }
        .reviews-search:focus {
          border-color: #6c9874;
          box-shadow: 0 0 0 3px rgba(108, 152, 116, .13);
        }
        .reviews-search::placeholder { color: #8a968c; }
        .reviews-table { min-width: 760px; }
        .reviews-table th {
          padding: 17px 14px;
          color: #315d3c;
          background: #f5f8f4;
          font-size: 14px;
          border-bottom: 1px solid #e1e9df;
        }
        .reviews-table td {
          padding: 17px 14px;
          color: #344239;
          font-size: 14px;
          border-bottom: 1px solid #edf1ec;
        }
        .reviews-table tbody tr:hover { background: #f8faf7; }
        .reviews-status {
          padding: 6px 11px;
          border-radius: 20px;
          color: #315d3c;
          background: #eef5ed;
          border: 1px solid #dce9dc;
          font-size: 12px;
          font-weight: 700;
        }
        .reviews-empty {
          padding: 48px 15px;
          color: #748177;
          font-size: 15px;
        }
        .reviews-empty-icon { color: #52745a; font-size: 30px; }
        .reviews-error {
          color: #a33d35;
          background: #fff4f2;
          border: 1px solid #f0d5d1;
          font-size: 14px;
        }
        @media (max-width: 600px) {
          .reviews-page { padding: 22px 15px; }
          .reviews-panel { padding: 15px; }
          .review-stat { padding: 19px; }
          .reviews-header .reviews-button { width: 100%; }
        }

      `}</style>

      <header className="reviews-header">
        <div className="reviews-heading-block">

          <div className="reviews-eyebrow">
            Administration / Customer Feedback
          </div>

          <h1 className="reviews-title">Reviews &amp; Enquiries</h1>

          <p className="reviews-subtitle">
            View customer feedback and manage customer enquiries.
          </p>
        </div>

        <button
          type="button"
          className="reviews-button"
          onClick={() => void loadData()}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </header>

      {error && (
        <div className="reviews-error" role="alert">
          {error}{" "}
          <button
            type="button"
            className="reviews-button"
            onClick={() => void loadData()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="reviews-stats">
        <StatCard
          title="Total Reviews"
          value={reviews.length}
          detail="All customer reviews"
          icon="☆"
        />

        <StatCard
          title="Total Enquiries"
          value={enquiries.length}
          detail="All customer enquiries"
          icon="▤"
        />

        <StatCard
          title="Pending Reviews"
          value={pendingReviews}
          detail="Reviews awaiting approval"
          icon="◷"
        />

        <StatCard
          title="Pending Enquiries"
          value={pendingEnquiries}
          detail="Enquiries awaiting response"
          icon="✉"
        />
      </section>

      <section className="reviews-panel">
        <div className="reviews-tabs">
          <button
            type="button"
            className={`reviews-tab${activeTab === "reviews" ? " active" : ""}`}
            onClick={() => setActiveTab("reviews")}
          >
            Reviews ({reviews.length})
          </button>

          <button
            type="button"
            className={`reviews-tab${activeTab === "enquiries" ? " active" : ""}`}
            onClick={() => setActiveTab("enquiries")}
          >
            Enquiries ({enquiries.length})
          </button>
        </div>

        <input
          className="reviews-search"
          type="search"
          aria-label="Search current records"
          placeholder={
            activeTab === "reviews"
              ? "Search customer, product or review..."
              : "Search name, email, subject or enquiry..."
          }
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {loading ? (
          <div className="reviews-empty">Loading customer feedback...</div>
        ) : activeTab === "reviews" ? (
          <div className="reviews-table-wrap">
            <table className="reviews-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredReviews.map((review) => (
                  <tr key={review.id}>
                    <td>
                      {review.customer_name ||
                        review.customer ||
                        review.email ||
                        "—"}
                    </td>
                    <td>{review.product_name || review.product || "—"}</td>
                    <td>
                      {review.rating !== undefined && review.rating !== null
                        ? `${review.rating}/5`
                        : "—"}
                    </td>
                    <td>{review.comment || review.review || "—"}</td>
                    <td>
                      <span className="reviews-status">
                        {titleCase(review.status)}
                      </span>
                    </td>
                    <td>{formatDate(review.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredReviews.length === 0 && (
              <div className="reviews-empty">
                <div className="reviews-empty-icon">▤</div>
                <div style={{ fontWeight: 700, marginBottom: 7 }}>
                  {search ? "No matching reviews found." : "No reviews found."}
                </div>
                <div style={{ color: "#91a597" }}>
                  {search
                    ? "Try a different search term."
                    : "Customer reviews will appear here when available."}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="reviews-table-wrap">
            <table className="reviews-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Subject</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredEnquiries.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td>{enquiry.name || "—"}</td>
                    <td>
                      <div>{enquiry.email || "—"}</div>
                      {enquiry.phone && (
                        <div style={{ color: "#91a597", marginTop: 4 }}>
                          {enquiry.phone}
                        </div>
                      )}
                    </td>
                    <td>{enquiry.subject || "—"}</td>
                    <td style={{ minWidth: 220, maxWidth: 380 }}>
                      {enquiry.message || "—"}
                    </td>
                    <td>
                      <span className="reviews-status">
                        {titleCase(enquiry.status)}
                      </span>
                    </td>
                    <td>{formatDate(enquiry.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredEnquiries.length === 0 && (
              <div className="reviews-empty">
                <div className="reviews-empty-icon">▤</div>
                <div style={{ fontWeight: 700, marginBottom: 7 }}>
                  {search
                    ? "No matching enquiries found."
                    : "No enquiries found."}
                </div>
                <div style={{ color: "#91a597" }}>
                  {search
                    ? "Try a different search term."
                    : "Customer enquiries will appear here when available."}
                </div>
              </div>
            )}
          </div>
        )}

        <div
          style={{
            marginTop: 15,
            color: "#819787",
            fontSize: 11,
            textAlign: "right",
          }}
        >
          {currentCount} {activeTab} displayed
        </div>
      </section>
    </main>
  );
}
