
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
    <main
      className="min-h-screen bg-[#061810] bg-cover bg-center bg-fixed px-4 py-8 text-[#e4c56e] sm:px-8"
      style={{ backgroundImage: "url('/images/hero/Golden Coconut Palm Canopy.png')" }}
    >
      {/* Dark overlay; no sidebar */}
      <div className="fixed inset-0 -z-0 bg-[#061810]/80" />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Header and logo */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-5 border-b border-[#e4c56e]/20 pb-6">
          <div className="flex items-center gap-4">
            <img
              src="/images/logo.png.jpeg"
              alt="Go Green Shop logo"
              className="h-16 w-16 rounded-lg object-contain"
            />

            <div>
              <h1 className="text-3xl font-bold">Product Categories</h1>
              <p className="mt-2 text-sm text-gray-300">
                View and manage categories used by your store.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadCategories()}
            disabled={loading}
            className="rounded-lg border border-[#e4c56e]/50 bg-[#061810]/70 px-5 py-3 transition hover:bg-[#e4c56e]/10 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/40 bg-red-950/80 p-4 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-green-500/40 bg-green-950/80 p-4 text-sm text-green-200"
          >
            {message}
          </div>
        )}

        {/* Add category */}
        <section className="rounded-2xl border border-white/10 bg-[#04150e]/90 p-5 backdrop-blur-sm sm:p-6">
          <h2 className="mb-5 text-xl font-semibold">Add Category</h2>

          <form
            onSubmit={handleAddCategory}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="Enter category name"
              maxLength={100}
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0b2117] px-4 py-3 text-white outline-none placeholder:text-gray-400 focus:border-[#e4c56e]"
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#e4c56e] px-6 py-3 font-semibold text-[#061810] transition hover:bg-[#f0d889] disabled:opacity-50"
            >
              {saving ? "Adding..." : "Add Category"}
            </button>
          </form>

          <p className="mt-3 text-xs text-gray-300">
            Create and manage your store categories here.
          </p>
        </section>

        {/* Category list */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-[#04150e]/90 p-5 backdrop-blur-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">All Categories</h2>
              <p className="mt-1 text-sm text-gray-300">
                {filtered.length} categories found
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories..."
              className="w-full rounded-lg border border-white/15 bg-[#0b2117] px-4 py-3 text-white outline-none placeholder:text-gray-400 focus:border-[#e4c56e] sm:max-w-xs"
            />
          </div>

          {loading ? (
            <p className="py-10 text-center text-gray-300">
              Loading categories...
            </p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-gray-300">
              {search
                ? "No categories match your search."
                : "No categories found. Add your first category above."}
            </p>
          ) : (
            <div className="space-y-3">
              {filtered.map((category) => (
                <article
                  key={category.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0b2117]/95 p-4 transition hover:border-[#e4c56e]/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#e4c56e]/15 text-lg font-bold">
                      {category.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words font-medium text-white">
                        {category.name}
                      </h3>
                      <p className="mt-1 text-xs text-gray-300">
                        {category.description || "Product category"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-[#e4c56e]/40 px-3 py-1 text-xs text-[#e4c56e]">
                      Active
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(category)}
                      disabled={deletingId !== null}
                      className="rounded-lg border border-red-500/50 px-4 py-2 text-sm text-red-300 transition hover:bg-red-500/15 disabled:opacity-50"
                    >
                      {deletingId === category.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="py-6 text-center text-xs text-gray-300">
          Go Green Shop · Product Category Management
        </footer>
      </div>
    </main>
  );
}
