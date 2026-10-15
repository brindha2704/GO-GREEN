import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { fetchCategories } from '../../services/api';
import '../../styles/navbar.css';
import logo from '../../assets/logo.jpg';

function Navbar() {
  const { itemCount, notification } = useCart();
  const { wishlistCount, wishlistNotification } = useWishlist();
  const [navSearch, setNavSearch] = useState('');
  const [isNavCollapsed, setIsNavCollapsed] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  const loadCategories = useCallback(async () => {
    try {
      const data = await fetchCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load categories for Navbar:', err);
      setCategories([]);
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  // Fetch categories on mount and listen to admin changes
  useEffect(() => {
    loadCategories();

    const handleCategoryChange = () => {
      loadCategories();
    };

    const handleStorageEvent = (e) => {
      if (e.key === 'gogreen_cross_tab_event') {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.type === 'categories-changed') {
            loadCategories();
          }
        } catch {
          // Ignore parse errors
        }
      }
    };

    window.addEventListener('gogreen:categories-changed', handleCategoryChange);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener('gogreen:categories-changed', handleCategoryChange);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [loadCategories]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 15) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setIsNavCollapsed(true);
    setIsDropdownOpen(false);
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (navSearch.trim()) {
      navigate(`/shop?search=${encodeURIComponent(navSearch.trim())}`);
      setIsNavCollapsed(true);
      setIsDropdownOpen(false);
    }
  };

  const toggleDropdown = () => {
    setIsDropdownOpen((prev) => {
      const nextState = !prev;
      if (nextState) {
        loadCategories();
      }
      return nextState;
    });
  };

  const isActive = (path) => location.pathname === path;

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <>
      <header className={`gogreen-header ${isScrolled ? 'is-scrolled' : ''}`}>
        {/* Top Announcement Bar */}
        <div className="top-banner-bar py-1">
          <div className="container d-flex justify-content-between align-items-center">
            <span className="d-flex align-items-center gap-2 banner-text-wrap">
              <span className="banner-icon">🌿</span>
              <span className="banner-text">100% Eco-Friendly Coconut Coir Products | Handcrafted for Sustainable Living</span>
            </span>
            <div className="d-none d-md-flex align-items-center gap-4 small banner-badges-wrap">
              <span><i className="bi bi-box-seam me-1 text-success-light"></i> Plastic-Free Packaging</span>
              <span><i className="bi bi-shield-check me-1 text-success-light"></i> Organic & Biodegradable</span>
              <Link to="/admin" className="admin-portal-link">
                <i className="bi bi-gear-fill me-1"></i> Admin Portal
              </Link>
            </div>
          </div>
        </div>

        {/* Main Navbar */}
        <nav className="navbar navbar-expand-lg navbar-gogreen">
          <div className="container">
            {/* Brand Logo */}
            <Link
              className="brand-link"
              to="/"
              onClick={() => setIsNavCollapsed(true)}
              aria-label="GoGreen Home"
            >
              <div className="brand-badge">
                <img
                  src={logo}
                  alt="GoGreen Logo"
                  className="brand-logo-img"
                  width="40"
                  height="40"
                  loading="eager"
                />
              </div>
              <span className="brand-text">
                GoGreen<span className="brand-dot">.</span>
              </span>
            </Link>

            {/* Mobile Actions: Wishlist + Cart + Toggler */}
            <div className="d-flex align-items-center d-lg-none gap-2">
              <Link
                to="/shop/account/wishlist"
                className="mobile-action-btn mobile-wishlist-btn"
                aria-label="View Wishlist"
              >
                <i className="bi bi-heart text-danger"></i>
                {wishlistCount > 0 && (
                  <span key={`mobile-wished-${wishlistCount}`} className="mobile-badge-pill bg-danger">
                    {wishlistCount}
                  </span>
                )}
              </Link>
              <Link
                to="/cart"
                className="mobile-action-btn mobile-cart-btn"
                aria-label="View Cart"
              >
                <i className="bi bi-bag-check-fill text-white"></i>
                {itemCount > 0 && (
                  <span key={`mobile-cart-${itemCount}`} className="mobile-badge-pill bg-warning text-dark">
                    {itemCount}
                  </span>
                )}
              </Link>
              <button
                className="navbar-toggler-custom"
                type="button"
                onClick={() => setIsNavCollapsed(!isNavCollapsed)}
                aria-label="Toggle navigation menu"
                aria-expanded={!isNavCollapsed}
              >
                <i className={`bi ${isNavCollapsed ? 'bi-list' : 'bi-x-lg'}`}></i>
              </button>
            </div>

            {/* Collapsible Navigation Menu */}
            <div className={`collapse navbar-collapse ${!isNavCollapsed ? 'show' : ''}`} id="mainNavbar">
              <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-4 gap-lg-1">
                <li className="nav-item">
                  <Link
                    className={`nav-link nav-link-custom ${isActive('/') ? 'active' : ''}`}
                    to="/"
                    onClick={() => { setIsNavCollapsed(true); setIsDropdownOpen(false); }}
                  >
                    Home
                  </Link>
                </li>
                <li className="nav-item">
                  <Link
                    className={`nav-link nav-link-custom ${isActive('/shop') ? 'active' : ''}`}
                    to="/shop"
                    onClick={() => { setIsNavCollapsed(true); setIsDropdownOpen(false); }}
                  >
                    Shop All
                  </Link>
                </li>

                {/* Categories Dropdown */}
                <li ref={dropdownRef} className={`nav-item dropdown ${isDropdownOpen ? 'show' : ''}`}>
                  <button
                    className="nav-link nav-link-custom dropdown-toggle btn btn-link text-decoration-none border-0 bg-transparent"
                    type="button"
                    id="categoriesMenuBtn"
                    aria-expanded={isDropdownOpen}
                    onClick={toggleDropdown}
                  >
                    Categories
                  </button>
                  <ul
                    className={`dropdown-menu dropdown-menu-gogreen ${isDropdownOpen ? 'show' : ''}`}
                    aria-labelledby="categoriesMenuBtn"
                  >
                    {isLoadingCategories && categories.length === 0 ? (
                      <li className="px-3 py-3 text-muted small text-center">
                        <span className="spinner-border spinner-border-sm me-2 text-success" role="status" aria-hidden="true"></span>
                        Loading categories...
                      </li>
                    ) : categories.length === 0 ? (
                      <li className="px-3 py-3 text-muted small text-center">
                        <i className="bi bi-inbox fs-5 d-block mb-1 text-secondary"></i>
                        No categories available
                      </li>
                    ) : (
                      categories.map((cat) => (
                        <li key={cat.id || cat.slug}>
                          <Link
                            className="dropdown-item dropdown-item-gogreen"
                            to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                            onClick={() => { setIsNavCollapsed(true); setIsDropdownOpen(false); }}
                          >
                            <div className="d-flex flex-column">
                              <span className="dropdown-item-name">{cat.name}</span>
                              {cat.description && cat.description.trim() ? (
                                <span className="dropdown-item-desc text-truncate" style={{ maxWidth: '240px' }}>
                                  {cat.description.trim()}
                                </span>
                              ) : null}
                            </div>
                          </Link>
                        </li>
                      ))
                    )}
                  </ul>
                </li>

                <li className="nav-item">
                  <Link
                    className={`nav-link nav-link-custom ${isActive('/shop/account') ? 'active' : ''}`}
                    to="/shop/account"
                    onClick={() => { setIsNavCollapsed(true); setIsDropdownOpen(false); }}
                  >
                    My Account
                  </Link>
                </li>

                <li className="nav-item">
                  <Link
                    className={`nav-link nav-link-custom admin-nav-link ${isActive('/admin') ? 'active' : ''}`}
                    to="/admin"
                    onClick={() => { setIsNavCollapsed(true); setIsDropdownOpen(false); }}
                  >
                    <i className="bi bi-shield-lock-fill me-1"></i> Admin Panel
                  </Link>
                </li>
              </ul>

              {/* Quick Search Bar */}
              <form className="nav-search-form me-lg-3 my-2 my-lg-0" onSubmit={handleSearchSubmit}>
                <div className="nav-search-group">
                  <input
                    type="search"
                    className="nav-search-input"
                    placeholder="Search eco products..."
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    aria-label="Search products"
                  />
                  <button className="nav-search-btn" type="submit" aria-label="Submit search">
                    <i className="bi bi-search"></i>
                  </button>
                </div>
              </form>

              {/* Desktop Actions: Wishlist + Cart */}
              <div className="d-none d-lg-flex align-items-center gap-2">
                <Link
                  to="/shop/account/wishlist"
                  className="nav-action-btn nav-action-wishlist"
                  title="View Saved Wishlist"
                  aria-label="Saved Wishlist"
                >
                  <i className="bi bi-heart text-danger"></i>
                  <span>Wishlist</span>
                  {wishlistCount > 0 && (
                    <span key={`nav-wished-${wishlistCount}`} className="nav-badge-pill nav-badge-wishlist">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                <Link
                  to="/cart"
                  className="nav-action-btn nav-action-cart"
                  title="View Shopping Cart"
                  aria-label="Shopping Cart"
                  id="navbarCartButton"
                >
                  <i className="bi bi-bag-check-fill"></i>
                  <span>Cart</span>
                  {itemCount > 0 && (
                    <span key={`nav-cart-${itemCount}`} className="nav-badge-pill nav-badge-cart">
                      {itemCount}
                    </span>
                  )}
                </Link>
              </div>
            </div>
          </div>
        </nav>
      </header>

      {/* Global Toast Notifications (Cart & Wishlist) */}
      {(notification || wishlistNotification) && (
        <div className="gogreen-toast-container" role="status" aria-live="polite">
          {notification && (
            <div className={`gogreen-toast toast-${notification.type || 'success'}`}>
              <div className="toast-icon-circle">
                <i className={`bi ${notification.type === 'danger' ? 'bi-exclamation-triangle' : 'bi-check2'}`}></i>
              </div>
              <div className="toast-content">
                <span className="toast-title">{notification.type === 'danger' ? 'Notice' : 'Cart Updated'}</span>
                <span className="toast-message">{notification.message}</span>
              </div>
            </div>
          )}
          {wishlistNotification && (
            <div className={`gogreen-toast toast-${wishlistNotification.type || 'success'}`}>
              <div className="toast-icon-circle" style={{ background: '#ffe3e3', color: '#e63946' }}>
                <i className={`bi ${wishlistNotification.type === 'info' ? 'bi-heartbreak' : 'bi-heart-fill'}`}></i>
              </div>
              <div className="toast-content">
                <span className="toast-title">Wishlist</span>
                <span className="toast-message">{wishlistNotification.message}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default Navbar;
