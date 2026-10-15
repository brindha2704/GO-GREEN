import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminCategoryModal from '../../components/admin/AdminCategoryModal';
import { resolveProductImage } from '../../utils/imageHelper';
import {
  fetchCategories,
  fetchProducts,
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi,
  ensureAdminToken,
} from '../../services/api';
import '../../styles/admin.css';

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Search Filter
  const [search, setSearch] = useState('');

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
      console.error('Failed to load categories:', err);
      setError(err.message || 'Error fetching category catalog.');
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
    setEditingCategory(null);
    setShowModal(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setShowModal(true);
  };

  const handleSaveCategory = async (categoryData) => {
    try {
      setIsSaving(true);
      if (editingCategory) {
        await updateCategoryApi(editingCategory.id, categoryData);
        showNotification(`Category "${categoryData.name}" updated successfully! Store filters updated.`, 'success');
      } else {
        await createCategoryApi(categoryData);
        showNotification(`New category "${categoryData.name}" created and synced to customer website!`, 'success');
      }
      setShowModal(false);
      await loadData(false);
    } catch (err) {
      console.error('Category save failed:', err);
      showNotification(err.message || 'Failed to save category in PostgreSQL.', 'danger');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    const assignedCount = products.filter(
      (p) => p.categoryId === cat.id || p.category_id === cat.id || p.categorySlug === cat.slug
    ).length;

    if (assignedCount > 0) {
      const confirmed = window.confirm(
        `Category "${cat.name}" currently has ${assignedCount} products assigned to it.\n\nDeleting this category will reassign these products to default. Do you want to proceed?`
      );
      if (!confirmed) return;
    } else {
      if (!window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) {
        return;
      }
    }

    try {
      await deleteCategoryApi(cat.id, true);
      showNotification(`Category "${cat.name}" deleted. Synchronized with database.`, 'info');
      await loadData(false);
    } catch (err) {
      console.error('Category delete failed:', err);
      showNotification(err.message || 'Failed to delete category from database.', 'danger');
    }
  };

  const filteredCategories = categories.filter((c) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      (c.slug && c.slug.toLowerCase().includes(term)) ||
      (c.description && c.description.toLowerCase().includes(term))
    );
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
            <h2 className="pixel-overview-title">Category Management</h2>
            <p className="pixel-overview-sub">
              Curated product collections & catalog filters • Real-time PostgreSQL
            </p>
          </div>

          <div className="pixel-topbar-actions">
            {/* Search Input Field */}
            <div className="pixel-search-wrap">
              <i className="bi bi-search pixel-search-icon"></i>
              <input
                type="text"
                className="pixel-search-input"
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search categories"
              />
            </div>

            {/* Actions */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
              onClick={() => loadData(false)}
              disabled={isRefreshing}
              title="Refresh categories"
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              {isRefreshing ? 'Syncing...' : 'Refresh'}
            </button>

            <button
              type="button"
              className="btn btn-gogreen-primary btn-sm rounded-pill px-3 fw-semibold shadow-sm"
              onClick={handleOpenAdd}
            >
              <i className="bi bi-plus-lg me-1"></i> Add Category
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

        {/* Categories Table Card */}
        <div className="pixel-chart-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h5 className="pixel-chart-title mb-0">Active Collections</h5>
              <span className="small text-muted">Showing {filteredCategories.length} of {categories.length} categories</span>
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
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Description</th>
                  <th>Assigned Products</th>
                  <th className="text-end" style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5">
                      <div className="spinner-border text-success" role="status">
                        <span className="visually-hidden">Loading categories...</span>
                      </div>
                      <div className="text-muted small mt-2">Loading categories from PostgreSQL...</div>
                    </td>
                  </tr>
                ) : filteredCategories.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-2 d-block mb-2"></i>
                      No categories matched your search query.
                    </td>
                  </tr>
                ) : (
                  filteredCategories.map((c) => {
                    const assignedProds = products.filter(
                      (p) => p.categoryId === c.id || p.category_id === c.id || p.categorySlug === c.slug
                    );
                    return (
                      <tr key={c.id}>
                        <td>
                          <div
                            className="rounded-3 d-flex align-items-center justify-content-center bg-light border overflow-hidden shadow-sm"
                            style={{ width: '48px', height: '48px' }}
                          >
                            {c.image ? (
                              <img
                                src={resolveProductImage(c.image)}
                                alt={c.name}
                                className="w-100 h-100"
                                style={{ objectFit: 'cover' }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div
                              className="d-flex align-items-center justify-content-center w-100 h-100 text-muted"
                              style={{ display: c.image ? 'none' : 'flex' }}
                              title="No image uploaded"
                            >
                              <i className="bi bi-image text-secondary" style={{ fontSize: '1.25rem' }}></i>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="fw-bold text-dark">{c.name}</div>
                          <span className="badge bg-light text-muted border small">ID #{c.id}</span>
                        </td>
                        <td>
                          <code className="text-dark bg-light px-2 py-1 rounded small">
                            {c.slug}
                          </code>
                        </td>
                        <td>
                          <div className="small text-muted text-truncate" style={{ maxWidth: '340px' }}>
                            {c.description || 'Natural coconut coir catalog category'}
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1 rounded-pill fw-semibold">
                            {assignedProds.length} products
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              onClick={() => handleOpenEdit(c)}
                              title="Edit category"
                            >
                              <i className="bi bi-pencil-fill me-1"></i> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => handleDeleteCategory(c)}
                              title="Delete category"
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
      <AdminCategoryModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleSaveCategory}
        category={editingCategory}
        isSaving={isSaving}
      />
    </div>
  );
}

export default AdminCategories;
