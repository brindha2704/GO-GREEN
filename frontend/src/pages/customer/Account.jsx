import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchCurrentUser } from '../../services/api';
import useScrollReveal from '../../hooks/useScrollReveal';
import '../../styles/account.css';

function Account() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadUserProfile() {
      try {
        setLoading(true);
        setError(null);
        const userData = await fetchCurrentUser();
        if (isMounted) {
          setUser(userData);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load user profile:', err);
          setError(err.message || 'Unable to load profile.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUserProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // Scroll reveal
  useScrollReveal([user, loading]);

  return (
    <div className="account-view-page">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <div className="account-breadcrumb">
          <Link to="/">Home</Link>
          <i className="bi bi-chevron-right"></i>
          <span className="current">Customer Account</span>
        </div>

        {/* Header */}
        <div className="account-header-box">
          <div className="account-avatar-circle">
            <i className="bi bi-person-fill"></i>
          </div>
          <div>
            <h1 className="account-header-title">Customer Account</h1>
            <p className="account-header-subtitle">
              Review your saved delivery address, past orders, and eco-friendly wishlist.
            </p>
          </div>
        </div>

        {/* Profile Card */}
        <div className="account-profile-card">
          <h2 className="account-profile-title">
            <i className="bi bi-person-badge me-2 text-success"></i> Account Profile
          </h2>

          {loading ? (
            <div className="row g-3 py-2">
              <div className="col-12 col-md-6">
                <div className="skeleton-card p-3">
                  <div className="skeleton-box skeleton-line w-25 mb-2"></div>
                  <div className="skeleton-box skeleton-line w-75"></div>
                </div>
              </div>
              <div className="col-12 col-md-6">
                <div className="skeleton-card p-3">
                  <div className="skeleton-box skeleton-line w-25 mb-2"></div>
                  <div className="skeleton-box skeleton-line w-75"></div>
                </div>
              </div>
            </div>
          ) : error ? (
            <div className="alert alert-warning" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </div>
          ) : user ? (
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <div className="account-info-box">
                  <span className="account-info-label">Customer Name</span>
                  <div className="account-info-val">{user.name || 'Demo Customer'}</div>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="account-info-box">
                  <span className="account-info-label">Email Address</span>
                  <div className="account-info-val">{user.email || 'customer@email.com'}</div>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="account-info-box">
                  <span className="account-info-label">Contact Phone</span>
                  <div className="account-info-val">{user.phone || '+91 98765 43210'}</div>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="account-info-box">
                  <span className="account-info-label">Delivery Address</span>
                  <div className="account-info-val">{user.address || '123 Green Way, Eco City, India'}</div>
                </div>
              </div>

              <div className="col-12 mt-3">
                <span className="badge-eco">
                  <i className="bi bi-shield-check"></i> Verified Eco Shopper Profile
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Shortcuts: Orders & Wishlist */}
        <div className="account-nav-grid">
          <button
            type="button"
            className="account-nav-card"
            onClick={() => navigate('/shop/account/orders')}
          >
            <div className="d-flex align-items-center gap-3">
              <div className="account-nav-icon-wrap">
                <i className="bi bi-bag-check-fill"></i>
              </div>
              <div>
                <div className="account-nav-title">Order History</div>
                <p className="account-nav-desc">Review your past eco-friendly purchases and receipts</p>
              </div>
            </div>
            <i className="bi bi-chevron-right text-muted fs-4"></i>
          </button>

          <button
            type="button"
            className="account-nav-card"
            onClick={() => navigate('/shop/account/wishlist')}
          >
            <div className="d-flex align-items-center gap-3">
              <div className="account-nav-icon-wrap wishlist-theme">
                <i className="bi bi-heart-fill"></i>
              </div>
              <div>
                <div className="account-nav-title">My Wishlist</div>
                <p className="account-nav-desc">View and manage your saved sustainable products</p>
              </div>
            </div>
            <i className="bi bi-chevron-right text-muted fs-4"></i>
          </button>
        </div>
      </div>
    </div>
  );
}

export default Account;
