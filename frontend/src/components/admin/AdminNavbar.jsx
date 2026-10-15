import { Link, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.jpg';

function AdminNavbar({ onOpenAddModal }) {
  const location = useLocation();
  const currentPath = location.pathname;

  const isDashboardActive = currentPath === '/admin' || currentPath === '/admin/dashboard';
  const isProductsActive = currentPath === '/admin/products';
  const isCategoriesActive = currentPath === '/admin/categories';
  const isOrdersActive = currentPath === '/admin/orders';

  return (
    <header className="admin-header-bar border-bottom mb-4">
      {/* Top Branding Bar */}
      <div className="py-3 border-bottom border-success-subtle bg-dark-green">
        <div className="container d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <Link to="/admin" className="text-decoration-none d-flex align-items-center gap-2 text-white">
              <span className="admin-header-badge">
                <img
                  src={logo}
                  alt="GoGreen Logo"
                  className="admin-header-logo-img"
                  width="38"
                  height="38"
                />
              </span>
              <div>
                <h5 className="mb-0 fw-bold text-white">GoGreen Admin</h5>
                <small className="admin-header-subtitle text-white-50">PostgreSQL Store Management & Synchronization</small>
              </div>
            </Link>
          </div>

          <div className="d-flex align-items-center gap-2">
            {onOpenAddModal && (
              <button
                type="button"
                className="btn btn-gogreen-primary btn-sm py-2 px-3 shadow-sm"
                onClick={onOpenAddModal}
              >
                <i className="bi bi-plus-circle-fill me-1"></i>
                <span>Add Product</span>
              </button>
            )}

            <Link
              to="/shop"
              className="btn btn-outline-light btn-sm rounded-pill px-3 py-2 d-flex align-items-center gap-1"
              title="Open Customer Catalog"
              target="_blank"
            >
              <i className="bi bi-shop"></i>
              <span>Customer Website</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-white shadow-sm border-bottom">
        <div className="container d-flex flex-wrap align-items-center gap-2 py-2">
          <Link
            to="/admin"
            className={`btn btn-sm rounded-pill px-3 py-1 fw-medium text-decoration-none d-flex align-items-center gap-2 ${
              isDashboardActive ? 'btn-success text-white' : 'btn-light text-dark'
            }`}
          >
            <i className="bi bi-speedometer2"></i>
            <span>Dashboard</span>
          </Link>

          <Link
            to="/admin/products"
            className={`btn btn-sm rounded-pill px-3 py-1 fw-medium text-decoration-none d-flex align-items-center gap-2 ${
              isProductsActive ? 'btn-success text-white' : 'btn-light text-dark'
            }`}
          >
            <i className="bi bi-box-seam"></i>
            <span>Products</span>
          </Link>

          <Link
            to="/admin/categories"
            className={`btn btn-sm rounded-pill px-3 py-1 fw-medium text-decoration-none d-flex align-items-center gap-2 ${
              isCategoriesActive ? 'btn-success text-white' : 'btn-light text-dark'
            }`}
          >
            <i className="bi bi-tags"></i>
            <span>Categories</span>
          </Link>

          <Link
            to="/admin/orders"
            className={`btn btn-sm rounded-pill px-3 py-1 fw-medium text-decoration-none d-flex align-items-center gap-2 ${
              isOrdersActive ? 'btn-success text-white' : 'btn-light text-dark'
            }`}
          >
            <i className="bi bi-receipt"></i>
            <span>Customer Orders</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export default AdminNavbar;

