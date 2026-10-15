import { Link, useLocation } from 'react-router-dom';
import '../../styles/footer.css';
import logo from '../../assets/logo.jpg';

function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="gogreen-footer-modern">
      <div className="container">
        <div className="row g-4 mb-4">
          {/* Brand Info */}
          <div className="col-12 col-md-4">
            <Link to="/" className="footer-brand-title text-decoration-none">
              <div className="footer-brand-badge">
                <img
                  src={logo}
                  alt="GoGreen Logo"
                  className="footer-brand-logo-img"
                  width="38"
                  height="38"
                  loading="lazy"
                />
              </div>
              <span>GoGreen<span className="text-emerald">.</span></span>
            </Link>
            <p className="footer-brand-bio">
              Specializing in 100% natural, biodegradable coconut coir products.
              Committed to sustainable agriculture, eco-friendly horticulture, and zero-plastic living.
            </p>
            <div className="d-flex align-items-center gap-2 footer-location-text">
              <i className="bi bi-geo-alt-fill text-emerald"></i>
              <span>Coimbatore, Tamil Nadu, India</span>
            </div>
          </div>

          {/* Catalog Categories */}
          <div className="col-6 col-md-2">
            <h6 className="footer-heading">Catalog</h6>
            <ul className="footer-links-list">
              <li className="footer-link-item"><Link to="/shop?category=coir-mat">Coir Mats</Link></li>
              <li className="footer-link-item"><Link to="/shop?category=coir-pots">Coir Pots</Link></li>
              <li className="footer-link-item"><Link to="/shop?category=coir-roll">Coir Rolls</Link></li>
              <li className="footer-link-item"><Link to="/shop?category=coir-linear">Coir Liners</Link></li>
              <li className="footer-link-item"><Link to="/shop">All Products</Link></li>
            </ul>
          </div>

          {/* Customer Service / Account */}
          <div className="col-6 col-md-2">
            <h6 className="footer-heading">Account</h6>
            <ul className="footer-links-list">
              <li className="footer-link-item"><Link to="/shop/account">My Account</Link></li>
              <li className="footer-link-item"><Link to="/orders">My Orders</Link></li>
              <li className="footer-link-item"><Link to="/wishlist">Saved Wishlist</Link></li>
              <li className="footer-link-item"><Link to="/cart">Shopping Cart</Link></li>
              <li className="footer-link-item"><Link to="/admin">Admin Portal</Link></li>
            </ul>
          </div>

          {/* Sustainability Mission Box */}
          <div className="col-12 col-md-4">
            <h6 className="footer-heading">Eco Commitment</h6>
            <div className="footer-eco-box mb-3">
              <div className="footer-eco-line">
                <i className="bi bi-shield-check"></i>
                <span className="fw-semibold">100% Biodegradable & Organic</span>
              </div>
              <p className="small text-muted mb-0">
                All coir fibers are sourced naturally and enriched without synthetic coatings or microplastics.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <span className="badge-footer-tag">Plastic Free</span>
              <span className="badge-footer-tag">Carbon Negative</span>
              <span className="badge-footer-tag">Compostable</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
            <div>
              &copy; {currentYear} GO-GREEN 1. Handcrafted for sustainable living.
            </div>
            <div className="d-flex gap-3">
              <Link to="/shop" className="footer-bottom-link">Privacy Policy</Link>
              <Link to="/shop" className="footer-bottom-link">Terms of Service</Link>
              <Link to="/admin" className="footer-bottom-admin-link">Admin Portal</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
