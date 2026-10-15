import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminProductModal from '../../components/admin/AdminProductModal';
import {
  fetchProducts,
  fetchCategories,
  createProductApi,
  updateProductApi,
  deleteProductApi,
  deleteUploadedImageApi,
  ensureAdminToken,
} from '../../services/api';
import { resolveProductImage } from '../../utils/imageHelper';
import '../../styles/admin.css';

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [highlightId, setHighlightId] = useState(null);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Filter State
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('id_asc');

  const loadData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      await ensureAdminToken();
      const [catsRes, prodsRes] = await Promise.all([
        fetchCategories(),
        fetchProducts({ limit: 100 }),
      ]);
      setCategories(catsRes || []);
      setProducts(prodsRes.products || []);
    } catch (err) {
      console.error('Failed to load admin product list:', err);
      setError(err.message || 'Error fetching store inventory.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  const showNotification = (msg, type = 'success') => {
    setStatusMsg({ text: msg, type });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setShowModal(true);
  };

  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);
    setShowModal(true);
  };

  const handleSaveProduct = async (productData, newlyUploadedUrl) => {
    try {
      setIsSaving(true);
      let res;
      if (editingProduct) {
        res = await updateProductApi(editingProduct.id, productData);
        showNotification(`Product "${productData.name}" updated successfully! Customer store updated.`, 'success');
      } else {
        res = await createProductApi(productData);
        showNotification(`New product "${productData.name}" created and synced to customer website!`, 'success');
      }
      setShowModal(false);

      // Load updated data without unmounting the table or collapsing scroll
      await loadData(false);

      // Highlight the saved product and ensure it's visible without breaking scroll
      const savedId = res?.product?.id || res?.id || editingProduct?.id;
      if (savedId) {
        setHighlightId(savedId);
        setTimeout(() => setHighlightId(null), 4000);
        setTimeout(() => {
          const el = document.getElementById(`product-row-${savedId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 120);
      }
    } catch (err) {
      console.error('Save failed:', err);
      // Clean up orphaned uploaded image if product record save failed
      if (newlyUploadedUrl) {
        try {
          await deleteUploadedImageApi(newlyUploadedUrl);
        } catch (cleanupErr) {
          console.warn('Could not clean up orphaned image:', cleanupErr);
        }
      }
      showNotification(err.message || 'Failed to save product in PostgreSQL.', 'danger');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${prod.name}"? This change will immediately remove it from the customer store.`)) {
      return;
    }

    try {
      await deleteProductApi(prod.id);
      showNotification(`Product "${prod.name}" deleted. Synchronized with database.`, 'info');
      await loadData(false);
    } catch (err) {
      console.error('Delete failed:', err);
      showNotification(err.message || 'Failed to delete product from database.', 'danger');
    }
  };

  // Filter & Sort Logic
  const filteredProducts = products
    .filter((p) => {
      const matchesSearch =
        search === '' ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(search.toLowerCase()));

      const matchesCat =
        categoryFilter === '' ||
        p.categoryId === parseInt(categoryFilter, 10) ||
        p.category_id === parseInt(categoryFilter, 10) ||
        p.categorySlug === categoryFilter;

      return matchesSearch && matchesCat;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'price_asc':
          return parseFloat(a.price) - parseFloat(b.price);
        case 'price_desc':
          return parseFloat(b.price) - parseFloat(a.price);
        case 'stock_desc':
          return (b.stockQuantity ?? (b.inStock ? 50 : 0)) - (a.stockQuantity ?? (a.inStock ? 50 : 0));
        case 'stock_asc':
          return (a.stockQuantity ?? (a.inStock ? 50 : 0)) - (b.stockQuantity ?? (b.inStock ? 50 : 0));
        default:
          return a.id - b.id;
      }
    });

  return (
    <div className="pixel-admin-layout">
      {/* =========================================================
          LEFT SIDEBAR (Reference 2: Pixel Commerce)
          ========================================================= */}
      <AdminSidebar />

      {/* =========================================================
          MAIN CANVAS
          ========================================================= */}
      <main className="pixel-admin-main">
        {/* Topbar Header */}
        <header className="pixel-topbar">
          <div>
            <h2 className="pixel-overview-title">Products Management</h2>
            <p className="pixel-overview-sub">
              Live stock quantities & catalog synchronization • Real-time PostgreSQL
            </p>
          </div>

          <div className="pixel-topbar-actions">
            {/* Search Input Field */}
            <div className="pixel-search-wrap">
              <i className="bi bi-search pixel-search-icon"></i>
              <input
                type="text"
                className="pixel-search-input"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search products"
              />
            </div>

            {/* Category Filter */}
            <select
              className="form-select form-select-sm rounded-pill px-3 shadow-none border"
              style={{ width: 'auto' }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Sort Select */}
            <select
              className="form-select form-select-sm rounded-pill px-3 shadow-none border"
              style={{ width: 'auto' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
            >
              <option value="id_asc">Default (ID)</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="price_asc">Price (Low-High)</option>
              <option value="price_desc">Price (High-Low)</option>
              <option value="stock_desc">Stock (Highest)</option>
              <option value="stock_asc">Stock (Lowest)</option>
            </select>

            {/* Actions */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
              onClick={() => loadData(false)}
              disabled={isRefreshing}
              title="Refresh inventory"
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              {isRefreshing ? 'Syncing...' : 'Refresh'}
            </button>

            <button
              type="button"
              className="btn btn-gogreen-primary btn-sm rounded-pill px-3 fw-semibold shadow-sm"
              onClick={handleOpenAdd}
            >
              <i className="bi bi-plus-lg me-1"></i> Add Product
            </button>
          </div>
        </header>

        {/* Status Notification */}
        {statusMsg && (
          <div className={`alert alert-${statusMsg.type} alert-dismissible fade show shadow-sm mb-4`} role="alert">
            <i className={`bi ${statusMsg.type === 'success' ? 'bi-check-circle-fill' : 'bi-info-circle-fill'} me-2`}></i>
            <strong>{statusMsg.text}</strong>
            <button
              type="button"
              className="btn-close"
              onClick={() => setStatusMsg(null)}
              aria-label="Close"
            ></button>
          </div>
        )}

        {error && (
          <div className="alert alert-danger shadow-sm mb-4">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
          </div>
        )}

        {/* Product Inventory Table Card */}
        <div className="pixel-chart-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h5 className="pixel-chart-title mb-0">Store Inventory</h5>
              <span className="small text-muted">Showing {filteredProducts.length} of {products.length} products</span>
            </div>
            <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill">
              <i className="bi bi-broadcast me-1"></i> Live PostgreSQL Sync
            </span>
          </div>

          <div className="table-responsive admin-table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-muted small text-uppercase">
                <tr>
                  <th style={{ width: '80px' }}>Image</th>
                  <th>Product Details</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock Units</th>
                  <th>Status</th>
                  <th className="text-end" style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5">
                      <div className="spinner-border text-success" role="status">
                        <span className="visually-hidden">Loading inventory...</span>
                      </div>
                      <div className="text-muted small mt-2">Loading products from PostgreSQL...</div>
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-2 d-block mb-2"></i>
                      No products matched your search or category filter.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const imgSrc = resolveProductImage(p.image);
                    const isHighlighted = p.id === highlightId;
                    return (
                      <tr
                        key={p.id}
                        id={`product-row-${p.id}`}
                        className={isHighlighted ? 'admin-row-highlight' : ''}
                      >
                        <td>
                          <img
                            src={imgSrc}
                            alt={p.name}
                            className="rounded border"
                            style={{ width: '56px', height: '56px', objectFit: 'cover' }}
                          />
                        </td>
                        <td>
                          <div className="fw-bold text-dark">{p.name}</div>
                          <div className="small text-muted text-truncate" style={{ maxWidth: '300px' }}>
                            {p.shortDescription || p.description || 'Natural coconut coir eco product'}
                          </div>
                          <div className="d-flex flex-wrap gap-1 mt-1">
                            {p.isFeatured && (
                              <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                                <i className="bi bi-star-fill me-1"></i>Featured
                              </span>
                            )}
                            {p.discount && <span className="badge bg-danger-subtle text-danger">{p.discount}</span>}
                            {p.hasVariants && Array.isArray(p.variants) && p.variants.length > 0 ? (
                              <span className="badge bg-success-subtle text-success border border-success-subtle" title={p.variants.map((v) => `${v.size}: ₹${v.price}`).join(', ')}>
                                <i className="bi bi-tags me-1"></i>
                                {p.variants.length} Sizes ({p.variants.map((v) => v.size).join(', ')})
                              </span>
                            ) : (
                              <span className="badge bg-light text-dark border">{p.size || 'Standard'}</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-light text-success border border-success-subtle">
                            {p.categoryName || 'General'}
                          </span>
                        </td>
                        <td className="fw-bold text-success fs-6">
                          {p.hasVariants && p.minPrice !== undefined && p.maxPrice !== undefined && p.minPrice !== p.maxPrice ? (
                            <span>
                              ₹{Number(p.minPrice).toFixed(0)} - ₹{Number(p.maxPrice).toFixed(0)}
                            </span>
                          ) : (
                            <span>
                              ₹{Number(p.price).toFixed(2)}
                            </span>
                          )}
                          {p.oldPrice && (
                            <span className="text-muted text-decoration-line-through small fw-normal ms-1">
                              ₹{Number(p.oldPrice).toFixed(0)}
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-1">
                            <span className="fw-bold">{p.stockQuantity ?? (p.inStock ? 50 : 0)}</span>
                            <span className="small text-muted">units {p.hasVariants ? '(total)' : ''}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge rounded-pill ${p.inStock ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                            {p.inStock ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              onClick={() => handleOpenEdit(p)}
                              title="Edit product"
                            >
                              <i className="bi bi-pencil-fill me-1"></i> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => handleDeleteProduct(p)}
                              title="Delete product"
                            >
                              <i className="bi bi-trash3-fill"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Edit / Create Modal */}
      <AdminProductModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleSaveProduct}
        product={editingProduct}
        categories={categories}
        isSaving={isSaving}
      />
    </div>
  );
}

export default AdminProducts;
