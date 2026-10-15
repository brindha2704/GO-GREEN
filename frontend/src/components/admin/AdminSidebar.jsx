import { Link, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.jpg';

function AdminSidebar() {
  const location = useLocation();
  const currentPath = location.pathname;

  const isDashboard = currentPath === '/admin' || currentPath === '/admin/dashboard';
  const isOrders = currentPath === '/admin/orders';
  const isProducts = currentPath === '/admin/products';
  const isCategories = currentPath === '/admin/categories';

  return (
    <aside className="pixel-admin-sidebar">
      {/* Brand Identity */}
      <Link to="/admin" className="pixel-sidebar-brand text-decoration-none">
        <div className="pixel-brand-icon">
          <img
            src={logo}
            alt="GoGreen Logo"
            className="pixel-brand-logo-img"
            width="42"
            height="42"
            loading="eager"
          />
        </div>
        <div className="pixel-brand-info">
          <span className="pixel-brand-name">GoGreen<span className="pixel-brand-dot">.</span></span>
          <span className="pixel-brand-sub">Store Admin</span>
        </div>
      </Link>

      {/* Navigation Items (Reference 2: Pixel Commerce) */}
      <nav className="pixel-sidebar-nav">
        <Link to="/admin" className={`pixel-nav-link ${isDashboard ? 'active' : ''}`}>
          <span className="pixel-nav-icon"><i className="bi bi-grid-fill"></i></span>
          <span className="pixel-nav-label">Dashboard</span>
          <i className="bi bi-chevron-right pixel-nav-arrow"></i>
        </Link>

        <Link to="/admin/orders" className={`pixel-nav-link ${isOrders ? 'active' : ''}`}>
          <span className="pixel-nav-icon"><i className="bi bi-receipt"></i></span>
          <span className="pixel-nav-label">Orders</span>
          <i className="bi bi-chevron-right pixel-nav-arrow"></i>
        </Link>

        <Link to="/admin/products" className={`pixel-nav-link ${isProducts ? 'active' : ''}`}>
          <span className="pixel-nav-icon"><i className="bi bi-box-seam"></i></span>
          <span className="pixel-nav-label">Products</span>
          <i className="bi bi-chevron-right pixel-nav-arrow"></i>
        </Link>

        <Link to="/admin/categories" className={`pixel-nav-link ${isCategories ? 'active' : ''}`}>
          <span className="pixel-nav-icon"><i className="bi bi-tags"></i></span>
          <span className="pixel-nav-label">Categories</span>
          <i className="bi bi-chevron-right pixel-nav-arrow"></i>
        </Link>

        <Link to="/admin#sales-analytics" className="pixel-nav-link">
          <span className="pixel-nav-icon"><i className="bi bi-graph-up-arrow"></i></span>
          <span className="pixel-nav-label">Analytics</span>
          <i className="bi bi-chevron-right pixel-nav-arrow"></i>
        </Link>

        <Link to="/shop" target="_blank" className="pixel-nav-link pixel-nav-external">
          <span className="pixel-nav-icon"><i className="bi bi-shop"></i></span>
          <span className="pixel-nav-label">Storefront ↗</span>
        </Link>
      </nav>

      {/* Bottom PostgreSQL Telemetry Card */}
      <div className="pixel-sidebar-footer">
        <div className="pixel-support-card">
          <div className="pixel-support-icon">
            <i className="bi bi-database-check text-success"></i>
          </div>
          <div>
            <div className="pixel-support-title">PostgreSQL Ground Truth</div>
            <div className="pixel-support-desc">Live DB Synchronized</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default AdminSidebar;
