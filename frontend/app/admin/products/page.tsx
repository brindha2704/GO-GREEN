
"use client";

import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import Link from "next/link";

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

export default function AdminProductsPage() {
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

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03150e] text-[#f5f0df]">
      {/* Coconut tree background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage:
            "url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')",
        }}
      />

      {/* Dark green overlay keeps text readable */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#03150e]/70"
      />

      <div className="relative z-10">
      <header className="border-b border-white/10 bg-[#061810]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <img
                src="/images/logo.png.jpeg"
                alt="Go-Green logo"
                width={58}
                height={58}
                className="h-[58px] w-[58px] rounded-xl border border-[#e4c56e]/30 bg-[#061810] object-contain p-1"
                onError={(event) => {
                  console.error(
                    "Go-Green logo failed to load:",
                    event.currentTarget.src
                  );
                }}
              />
              <span className="text-sm font-bold tracking-[0.2em] text-[#e4c56e]">
                GO-GREEN
              </span>
            </Link>

            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Product Management
            </h1>

            <p className="mt-1 text-sm text-white/60">
              Add new products and remove existing products.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/shop"
              className="rounded-full border border-white/20 px-4 py-2 text-sm hover:border-[#e4c56e] hover:text-[#e4c56e]"
            >
              View Shop
            </Link>

            <button
              type="button"
              onClick={() => void loadProducts()}
              disabled={loading}
              className="rounded-full bg-[#e4c56e] px-4 py-2 text-sm font-bold text-[#172315] disabled:opacity-60"
            >
              {loading ? "Refreshing..." : "Refresh Products"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <section className="h-fit rounded-2xl border border-[#e4c56e]/25 bg-[#061810] p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e4c56e]">
            Inventory
          </p>

          <h2 className="mt-2 text-xl font-bold">Add a Product</h2>

          <p className="mt-1 text-sm text-white/60">
            Add a new product to your catalogue.
          </p>

          <form onSubmit={addProduct} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="product-name"
                className="mb-1.5 block text-sm font-medium"
              >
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
                className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
              />
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="mb-1.5 block text-sm font-medium"
              >
                Category *
              </label>

              <select
                id="product-category"
                name="category"
                value={form.category}
                onChange={updateField}
                required
                className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-description"
                className="mb-1.5 block text-sm font-medium"
              >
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
                className="w-full resize-y rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="product-price"
                  className="mb-1.5 block text-sm font-medium"
                >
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
                  className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-original-price"
                  className="mb-1.5 block text-sm font-medium"
                >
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
                  className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="product-stock"
                  className="mb-1.5 block text-sm font-medium"
                >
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
                  className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-rating"
                  className="mb-1.5 block text-sm font-medium"
                >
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
                  className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-rating-count"
                  className="mb-1.5 block text-sm font-medium"
                >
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
                  className="w-full rounded-lg border border-white/15 bg-[#03150e] px-3 py-2.5 text-sm outline-none focus:border-[#e4c56e]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="product-image"
                className="mb-1.5 block text-sm font-medium"
              >
                Product image
              </label>

              <input
                id="product-image"
                name="image"
                type="file"
                accept="image/*"
                onChange={updateImage}
                className="block w-full text-sm text-white/70 file:mr-3 file:rounded-full file:border-0 file:bg-[#e4c56e] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#172315]"
              />

              <p className="mt-1.5 text-xs text-white/50">
                Choose an image from your computer. Optional if your API allows
                it.
              </p>

              {form.image && (
                <p className="mt-2 break-all text-xs text-[#e4c56e]">
                  Selected: {form.image.name}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-[#e4c56e] px-5 py-3 text-sm font-bold text-[#172315] transition hover:bg-[#f1d98b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Adding Product..." : "+ Add Product"}
            </button>
          </form>
        </section>

        <section className="min-w-0">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e4c56e]">
                Current catalogue
              </p>

              <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                All Products ({products.length})
              </h2>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or category..."
              aria-label="Search products"
              className="w-full rounded-full border border-white/15 bg-[#061810] px-4 py-2.5 text-sm outline-none focus:border-[#e4c56e] sm:max-w-xs"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-400/30 bg-red-950/40 p-4 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-950/40 p-4 text-sm text-emerald-200"
            >
              {message}
            </div>
          )}

          {loading ? (
            <div className="mt-6 rounded-2xl border border-white/10 bg-[#061810] p-10 text-center text-white/70">
              Loading products...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-white/10 bg-[#061810] p-10 text-center">
              <p className="font-semibold">No products found</p>

              <p className="mt-2 text-sm text-white/60">
                {products.length === 0
                  ? "Add your first product using the form."
                  : "Try a different search."}
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <article
                  key={String(product.id)}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#061810]"
                >
                  <div className="flex h-44 items-center justify-center bg-[#e9e7d9]">
                    {product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-contain p-3"
                      />
                    ) : (
                      <div className="text-center text-[#315b3c]">
                        <div className="text-4xl">✳</div>
                        <div className="mt-2 text-xs font-bold tracking-widest">
                          GO-GREEN
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#e4c56e]">
                          {product.category}
                        </p>

                        <h3 className="mt-1 break-words font-semibold">
                          {product.name}
                        </h3>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                          product.is_active === false
                            ? "bg-red-900/70 text-red-200"
                            : "bg-emerald-900/70 text-emerald-200"
                        }`}
                      >
                        {product.is_active === false ? "Inactive" : "Active"}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-3 min-h-[3.75rem] text-xs leading-5 text-white/60">
                      {product.description || "No description provided."}
                    </p>

                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-bold text-[#e4c56e]">
                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                      </span>

                      {product.original_price !== null &&
                        product.original_price !== undefined && (
                          <span className="text-xs text-white/45 line-through">
                            ₹
                            {Number(product.original_price).toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        )}
                    </div>

                    <div className="mt-2 flex justify-between text-xs text-white/60">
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
                      className="mt-4 w-full rounded-full border border-red-400/40 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-950/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === product.id
                        ? "Deleting..."
                        : "Delete Product"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      </div>
    </main>
  );
}
