
"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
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

type Product = {
  id: string | number;
  name: string;
  category: string;
  description: string | null;
  price: number | string;
  original_price: number | string | null;
  stock: number | string | null;
  rating?: number | string | null;
  rating_count?: number | string | null;
  image: string | null;
  is_active?: boolean;
};

type ProductForm = {
  name: string;
  category: string;
  description: string;
  price: string;
  original_price: string;
  stock: string;
  rating: string;
  rating_count: string;
  image: File | null;
};

const INITIAL_FORM: ProductForm = {
  name: "",
  category: "Doormats",
  description: "",
  price: "",
  original_price: "",
  stock: "0",
  rating: "0",
  rating_count: "0",
  image: null,
};

const CATEGORIES = [
  "Doormats",
  "Printed Doormats",
  "Shape Mats",
  "Coir Rolls",
  "Pots",
  "Liners",
  "Garden Mats",
];

function AdminProductsContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductForm>(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/products", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Unable to load products.");
      }

      const rows = Array.isArray(result) ? result : result.products;
      setProducts(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function updateField(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateImage(event: ChangeEvent<HTMLInputElement>) {
    setForm((current) => ({
      ...current,
      image: event.target.files?.[0] ?? null,
    }));
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.name.trim()) {
      setError("Please enter a product name.");
      return;
    }

    const price = Number(form.price);
    const originalPrice = Number(form.original_price);
    const stock = Number(form.stock);
    const rating = Number(form.rating);
    const ratingCount = Number(form.rating_count);

    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid selling price.");
      return;
    }

    if (!Number.isFinite(originalPrice) || originalPrice < 0) {
      setError("Enter a valid original price.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number (0 or more).");
      return;
    }

    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      setError("Rating must be between 0 and 5.");
      return;
    }

    if (!Number.isInteger(ratingCount) || ratingCount < 0) {
      setError("Rating count must be a whole number (0 or more).");
      return;
    }

    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("category", form.category);
    formData.append("description", form.description.trim());
    formData.append("price", String(price));
    formData.append("original_price", String(originalPrice));
    formData.append("stock", String(stock));
    formData.append("rating", String(rating));
    formData.append("rating_count", String(ratingCount));

    if (form.image) {
      formData.append("image", form.image);
    }

    setSaving(true);

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        body: formData,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Unable to add product.");
      }

      setForm(INITIAL_FORM);

      const imageInput = document.getElementById(
        "product-image"
      ) as HTMLInputElement | null;

      if (imageInput) imageInput.value = "";

      setMessage("Product added successfully.");
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while adding the product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Delete "${product.name}" permanently? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingId(product.id);

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(String(product.id))}`,
        { method: "DELETE" }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete product.");
      }

      setProducts((current) =>
        current.filter((item) => String(item.id) !== String(product.id))
      );

      setMessage(`"${product.name}" was deleted.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while deleting the product."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const filteredProducts = products.filter((product) => {
    const query = search.trim().toLowerCase();

    return (
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query)
    );
  });

  const activeProducts = products.filter((product) => product.is_active !== false).length;
  const outOfStockProducts = products.filter((product) => Number(product.stock ?? 0) <= 0).length;

  return (
    <main
      className="min-h-screen bg-[#f7f8f8] text-[#20272b]"
      style={{ display: "block", width: "100%", minWidth: 0, overflowX: "hidden" }}
    >
      {/* Main Products workspace */}
      <section className="min-w-0 w-full" style={{ width: "100%", minWidth: 0 }}>
        <header className="flex min-h-[100px] flex-col justify-center gap-4 border-b border-[#dce2e4] bg-white px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wide text-[#8a9397]">
              Administration / Catalogue
            </p>
            <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight text-[#20272b]">
              Product Management
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/shop"
              className="rounded-xl border border-[#dcebd8] bg-white px-5 py-2.5 text-[13px] font-medium text-[#527b59] transition hover:bg-[#f4faf2]"
            >
              View Shop
            </Link>
            <button
              type="button"
              onClick={() => void loadProducts()}
              disabled={loading}
              className="rounded-xl border border-[#dcebd8] bg-white px-5 py-2.5 text-[13px] font-medium text-[#527b59] transition hover:bg-[#f4faf2] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh Products"}
            </button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] px-8 py-9">
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[14px] font-medium text-[#527b59]">
                Store performance
              </p>
              <h2 className="mt-2 text-[40px] font-semibold leading-tight tracking-tight text-[#20272b]">
                Manage your products
              </h2>
              <p className="mt-2 text-[16px] text-[#879095]">
                Add, review and manage products in your store catalogue.
              </p>
            </div>
            <button
              type="button"
              onClick={() => document.getElementById("add-product-form")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="rounded-xl bg-[#b9dcae] px-5 py-3 text-[13px] font-semibold text-[#243b29] transition hover:bg-[#a9d29c]"
            >
              + Add Product
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
            >
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="mb-6 rounded-xl border border-[#d3e8ce] bg-[#f0f8ee] px-4 py-3 text-[13px] text-[#426b49]"
            >
              {message}
            </div>
          )}

          {/* Summary cards in the same style as the dashboard */}
          <section className="mb-6 grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {[
              {
                title: "Total Products",
                value: products.length,
                description: "Products in your catalogue",
                icon: "▦",
              },
              {
                title: "Active Products",
                value: activeProducts,
                description: "Products visible in your shop",
                icon: "✓",
              },
              {
                title: "Out of Stock",
                value: outOfStockProducts,
                description: "Products needing restock",
                icon: "◇",
              },
              {
                title: "Categories",
                value: new Set(products.map((product) => product.category)).size,
                description: "Product categories available",
                icon: "▤",
              },
            ].map((stat) => (
              <article
                key={stat.title}
                className="rounded-2xl border border-[#e0e4e5] bg-white p-5 shadow-[0_1px_3px_rgba(20,35,30,0.025)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[16px] text-[#899196]">{stat.title}</p>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#d5e4d2] bg-[#e7f1e5] text-[22px] text-[#527b59]">
                    {stat.icon}
                  </span>
                </div>
                <p className="mt-3 text-[32px] font-semibold leading-none tracking-tight text-[#20272b]">
                  {stat.value}
                </p>
                <p className="mt-4 text-[13px] text-[#9aa1a4]">
                  {stat.description}
                </p>
              </article>
            ))}
          </section>

          <div className="grid items-start gap-6 2xl:grid-cols-[minmax(340px,390px)_minmax(0,1fr)]">
            {/* Add product form — all original fields and validation retained */}
            <section
              id="add-product-form"
              className="h-fit rounded-2xl border border-[#e0e4e5] bg-white p-5 shadow-[0_1px_3px_rgba(20,35,30,0.025)] sm:p-6"
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#64836a]">
                Inventory
              </p>
              <h3 className="mt-2 text-[21px] font-semibold text-[#20272b]">
                Add a Product
              </h3>
              <p className="mt-1 text-[15px] text-[#879095]">
                Add a new product to your catalogue.
              </p>

              <form onSubmit={addProduct} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="product-name" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                    Product name *
                  </label>
                  <input
                    id="product-name"
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    required
                    maxLength={160}
                    placeholder="e.g. Natural Coir Doormat"
                    className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3.5 py-3 text-[15px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="product-category" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                    Category *
                  </label>
                  <select
                    id="product-category"
                    name="category"
                    value={form.category}
                    onChange={updateField}
                    required
                    className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3.5 py-3 text-[15px] text-[#20272b] outline-none focus:border-[#a8cba2]"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="product-description" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    rows={3}
                    maxLength={2000}
                    placeholder="Describe the product..."
                    className="w-full resize-y rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3.5 py-3 text-[15px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="product-price" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                      Selling price (₹) *
                    </label>
                    <input
                      id="product-price"
                      name="price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={updateField}
                      required
                      placeholder="299"
                      className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3.5 py-3 text-[15px] text-[#20272b] outline-none focus:border-[#a8cba2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="product-original-price" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                      Original price (₹) *
                    </label>
                    <input
                      id="product-original-price"
                      name="original_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.original_price}
                      onChange={updateField}
                      required
                      placeholder="399"
                      className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3.5 py-3 text-[15px] text-[#20272b] outline-none focus:border-[#a8cba2]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="product-stock" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                      Stock
                    </label>
                    <input
                      id="product-stock"
                      name="stock"
                      type="number"
                      min="0"
                      step="1"
                      value={form.stock}
                      onChange={updateField}
                      required
                      className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3 py-3 text-[15px] text-[#20272b] outline-none focus:border-[#a8cba2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="product-rating" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                      Rating
                    </label>
                    <input
                      id="product-rating"
                      name="rating"
                      type="number"
                      min="0"
                      max="5"
                      step="0.1"
                      value={form.rating}
                      onChange={updateField}
                      required
                      className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3 py-3 text-[15px] text-[#20272b] outline-none focus:border-[#a8cba2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="product-rating-count" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                      Reviews
                    </label>
                    <input
                      id="product-rating-count"
                      name="rating_count"
                      type="number"
                      min="0"
                      step="1"
                      value={form.rating_count}
                      onChange={updateField}
                      required
                      className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-3 py-3 text-[15px] text-[#20272b] outline-none focus:border-[#a8cba2]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="product-image" className="mb-1.5 block text-[15px] font-medium text-[#39454a]">
                    Product image
                  </label>
                  <input
                    id="product-image"
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                    onChange={updateImage}
                    className="block w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] p-2 text-[12px] text-[#657177] file:mr-3 file:rounded-lg file:border-0 file:bg-[#e7f1e5] file:px-3 file:py-2 file:text-[12px] file:font-semibold file:text-[#426b49]"
                  />
                  <p className="mt-1.5 text-[11px] text-[#929a9e]">
                    Optional. JPG, PNG, GIF, WebP, or AVIF, up to 5 MB.
                  </p>
                  {form.image && (
                    <p className="mt-2 break-all text-[12px] text-[#527b59]">
                      Selected: {form.image.name}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-[#b9dcae] px-5 py-3 text-[13px] font-semibold text-[#243b29] transition hover:bg-[#a9d29c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Adding Product..." : "+ Add Product"}
                </button>
              </form>
            </section>

            {/* Existing product catalogue */}
            <section className="min-w-0">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e0e4e5] bg-white p-5 shadow-[0_1px_3px_rgba(20,35,30,0.025)] sm:flex-row sm:items-center sm:px-6">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#64836a]">
                    Current catalogue
                  </p>
                  <h3 className="mt-1.5 text-[21px] font-semibold text-[#20272b]">
                    All Products ({products.length})
                  </h3>
                  <p className="mt-1 text-[12px] text-[#929a9e]">
                    Showing {filteredProducts.length} products
                  </p>
                </div>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name or category..."
                  aria-label="Search products"
                  className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-4 py-3 text-[15px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] sm:max-w-xs"
                />
              </div>

              {loading ? (
                <div className="mt-5 rounded-2xl border border-[#e0e4e5] bg-white p-10 text-center text-[15px] text-[#879095]">
                  Loading products...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-[#e0e4e5] bg-white p-10 text-center">
                  <p className="font-semibold text-[#20272b]">No products found</p>
                  <p className="mt-2 text-[15px] text-[#879095]">
                    {products.length === 0
                      ? "Add your first product using the form."
                      : "Try a different search."}
                  </p>
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <article
                      key={String(product.id)}
                      className="overflow-hidden rounded-2xl border border-[#e0e4e5] bg-white shadow-[0_1px_3px_rgba(20,35,30,0.025)] transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex h-48 items-center justify-center border-b border-[#edf0f0] bg-[#f5f7f5]">
                        {product.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-contain p-4"
                          />
                        ) : (
                          <div className="text-center text-[#64836a]">
                            <div className="text-4xl">◇</div>
                            <div className="mt-2 text-[11px] font-bold tracking-widest">
                              GO-GREEN
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64836a]">
                              {product.category}
                            </p>
                            <h4 className="mt-1 break-words text-[19px] font-semibold text-[#20272b]">
                              {product.name}
                            </h4>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                              product.is_active === false
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-[#dcebd8] bg-[#f0f8ee] text-[#527b59]"
                            }`}
                          >
                            {product.is_active === false ? "Inactive" : "Active"}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-3 min-h-[3.75rem] text-[12px] leading-5 text-[#7f898e]">
                          {product.description || "No description provided."}
                        </p>

                        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-[19px] font-semibold text-[#20272b]">
                            ₹{Number(product.price || 0).toLocaleString("en-IN")}
                          </span>
                          {product.original_price !== null &&
                            product.original_price !== undefined && (
                              <span className="text-[12px] text-[#9ba3a6] line-through">
                                ₹{Number(product.original_price).toLocaleString("en-IN")}
                              </span>
                            )}
                        </div>

                        <div className="mt-3 flex justify-between border-t border-[#edf0f0] pt-3 text-[11px] text-[#7f898e]">
                          <span>Stock: {Number(product.stock ?? 0)}</span>
                          <span>
                            Rating: {Number(product.rating ?? 0).toFixed(1)} (
                            {Number(product.rating_count ?? 0)})
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => void deleteProduct(product)}
                          disabled={deletingId === product.id}
                          className="mt-4 w-full rounded-xl border border-red-200 px-4 py-2.5 text-[12px] font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === product.id ? "Deleting..." : "Delete Product"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}

// Next.js App Router page entry point.
export default function Page() {
  return <AdminProductsContent />;
}
