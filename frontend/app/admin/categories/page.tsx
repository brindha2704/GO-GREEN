"use client";

import { useCallback, useEffect, useState } from "react";

type Category = {
  id: string;
  name: string;
  description: string | null;
  created_at?: string;
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/categories", {
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load categories.");
      }

      setCategories(Array.isArray(result.categories) ? result.categories : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  async function handleAddCategory(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const name = newCategory.trim();

    if (!name) {
      setError("Please enter a category name.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to add category.");
      }

      setNewCategory("");
      setMessage(result.message || "Category added successfully.");
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add category."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(category: Category) {
    if (!window.confirm(`Delete "${category.name}"?`)) return;

    setDeletingId(category.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: category.id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete category.");
      }

      setMessage(result.message || "Category deleted successfully.");
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete category."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = categories.filter((category) =>
    category.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <main className="categories-page">
      <style>{`
        * { box-sizing: border-box; }

        .categories-page {
          min-height: 100vh;
          width: 100%;
          padding: 38px clamp(22px, 4vw, 64px);
          color: #17231b;
          background: #f7f9f6;
          font-family: Arial, Helvetica, sans-serif;
        }

        .categories-container {
          width: 100%;
          max-width: 1240px;
          margin: 0 auto;
        }

        .categories-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 30px;
          padding-bottom: 25px;
          border-bottom: 1px solid #e3eae2;
        }

        .categories-eyebrow {
          margin-bottom: 10px;
          color: #66836c;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .categories-title {
          margin: 0;
          color: #17231b;
          font-size: clamp(32px, 3.5vw, 42px);
          line-height: 1.2;
          font-weight: 750;
          letter-spacing: -1px;
        }

        .categories-description {
          margin: 10px 0 0;
          color: #69766c;
          font-size: 16px;
          line-height: 1.6;
        }

        .categories-button {
          padding: 14px 22px;
          border: 1px solid #244d35;
          border-radius: 9px;
          background: #244d35;
          color: #fff;
          font: inherit;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: background .2s ease;
        }

        .categories-button:hover { background: #193d29; }
        .categories-button:disabled { opacity: .6; cursor: not-allowed; }

        .categories-alert {
          margin-bottom: 22px;
          padding: 16px 18px;
          border-radius: 10px;
          font-size: 15px;
          line-height: 1.5;
        }

        .categories-error {
          color: #a52f2f;
          background: #fff1ef;
          border: 1px solid #f2d2cd;
        }

        .categories-success {
          color: #285d37;
          background: #edf7ed;
          border: 1px solid #d1e8d2;
        }

        .categories-panel {
          padding: 28px;
          border: 1px solid #e2e9e1;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 3px 14px rgba(25, 55, 34, .035);
        }

        .categories-panel-title {
          margin: 0;
          color: #1b2a20;
          font-size: 23px;
          line-height: 1.3;
          font-weight: 750;
        }

        .categories-panel-description {
          margin: 8px 0 22px;
          color: #78847a;
          font-size: 15px;
          line-height: 1.5;
        }

        .categories-form {
          display: flex;
          align-items: stretch;
          gap: 14px;
        }

        .categories-input {
          min-width: 0;
          flex: 1;
          padding: 15px 17px;
          border: 1px solid #dce5dc;
          border-radius: 9px;
          background: #fff;
          color: #17231b;
          font: inherit;
          font-size: 16px;
          outline: none;
        }

        .categories-input::placeholder { color: #9aa49b; }
        .categories-input:focus {
          border-color: #6c9874;
          box-shadow: 0 0 0 3px rgba(108, 152, 116, .12);
        }

        .categories-help {
          margin: 12px 0 0;
          color: #7b877d;
          font-size: 14px;
          line-height: 1.5;
        }

        .categories-list-panel { margin-top: 24px; }

        .categories-list-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 18px;
          margin-bottom: 22px;
        }

        .categories-count {
          margin: 7px 0 0;
          color: #78847a;
          font-size: 15px;
        }

        .categories-search {
          width: 100%;
          max-width: 350px;
          padding: 14px 16px;
          border: 1px solid #dce5dc;
          border-radius: 9px;
          background: #fff;
          color: #17231b;
          font: inherit;
          font-size: 15px;
          outline: none;
        }

        .categories-search::placeholder { color: #9aa49b; }
        .categories-search:focus {
          border-color: #6c9874;
          box-shadow: 0 0 0 3px rgba(108, 152, 116, .12);
        }

        .categories-list {
          display: grid;
          gap: 13px;
        }

        .category-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 18px;
          padding: 19px 20px;
          border: 1px solid #e5ece4;
          border-radius: 11px;
          background: #fff;
          transition: border-color .2s ease, background .2s ease;
        }

        .category-item:hover {
          border-color: #c8dcc8;
          background: #fbfdfb;
        }

        .category-info {
          display: flex;
          align-items: center;
          gap: 15px;
          min-width: 0;
        }

        .category-avatar {
          display: grid;
          place-items: center;
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          border-radius: 12px;
          background: #e8f1e7;
          border: 1px solid #d8e7d6;
          color: #315d3c;
          font-size: 19px;
          font-weight: 750;
        }

        .category-name {
          margin: 0;
          color: #1d2a20;
          font-size: 17px;
          line-height: 1.4;
          font-weight: 700;
          overflow-wrap: anywhere;
        }

        .category-description {
          margin: 5px 0 0;
          color: #7b877d;
          font-size: 14px;
          line-height: 1.5;
        }

        .category-actions {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .category-status {
          padding: 7px 13px;
          border: 1px solid #d5e8d6;
          border-radius: 30px;
          background: #f0f8ef;
          color: #376c42;
          font-size: 13px;
          font-weight: 650;
        }

        .category-delete {
          padding: 10px 16px;
          border: 1px solid #e8c9c6;
          border-radius: 8px;
          background: #fff;
          color: #b33b35;
          font: inherit;
          font-size: 14px;
          font-weight: 650;
          cursor: pointer;
          transition: background .2s ease;
        }

        .category-delete:hover { background: #fff3f1; }
        .category-delete:disabled { opacity: .55; cursor: not-allowed; }

        .categories-empty {
          padding: 48px 20px;
          color: #78847a;
          text-align: center;
          font-size: 16px;
          line-height: 1.6;
        }

        @media (max-width: 650px) {
          .categories-page { padding: 22px 16px; }
          .categories-header { align-items: flex-start; }
          .categories-header .categories-button { width: 100%; }
          .categories-panel { padding: 20px; }
          .categories-form { flex-direction: column; }
          .categories-form .categories-button { width: 100%; }
          .categories-list-header { align-items: stretch; }
          .categories-search { max-width: none; }
          .category-item { align-items: flex-start; }
          .category-actions { width: 100%; justify-content: space-between; }
        }
      `}</style>

      <div className="categories-container">
        <header className="categories-header">
          <div>
            <div className="categories-eyebrow">Store Management</div>
            <h1 className="categories-title">Product Categories</h1>
            <p className="categories-description">
              View and manage categories used by your store.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCategories()}
            disabled={loading}
            className="categories-button"
          >
            {loading ? "Refreshing..." : "Refresh Categories"}
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="categories-alert categories-error"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="categories-alert categories-success"
          >
            {message}
          </div>
        )}

        <section className="categories-panel">
          <h2 className="categories-panel-title">Add Category</h2>
          <p className="categories-panel-description">
            Create a new category for organizing your store products.
          </p>

          <form onSubmit={handleAddCategory} className="categories-form">
            <input
              type="text"
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="Enter category name"
              maxLength={100}
              className="categories-input"
              aria-label="New category name"
            />

            <button
              type="submit"
              disabled={saving}
              className="categories-button"
            >
              {saving ? "Adding..." : "Add Category"}
            </button>
          </form>

          <p className="categories-help">
            Category names can contain up to 100 characters.
          </p>
        </section>

        <section className="categories-panel categories-list-panel">
          <div className="categories-list-header">
            <div>
              <h2 className="categories-panel-title">All Categories</h2>
              <p className="categories-count">
                {filtered.length} {filtered.length === 1 ? "category" : "categories"} found
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories..."
              aria-label="Search categories"
              className="categories-search"
            />
          </div>

          {loading ? (
            <p className="categories-empty">Loading categories...</p>
          ) : filtered.length === 0 ? (
            <p className="categories-empty">
              {search
                ? "No categories match your search."
                : "No categories found. Add your first category above."}
            </p>
          ) : (
            <div className="categories-list">
              {filtered.map((category) => (
                <article key={category.id} className="category-item">
                  <div className="category-info">
                    <div className="category-avatar">
                      {category.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <h3 className="category-name">{category.name}</h3>
                      <p className="category-description">
                        {category.description || "Product category"}
                      </p>
                    </div>
                  </div>

                  <div className="category-actions">
                    <span className="category-status">Active</span>

                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(category)}
                      disabled={deletingId !== null}
                      className="category-delete"
                    >
                      {deletingId === category.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
