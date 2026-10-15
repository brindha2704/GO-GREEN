import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { resolveProductImage } from '../../utils/imageHelper';
import useScrollReveal from '../../hooks/useScrollReveal';
import '../../styles/wishlist.css';

function Wishlist() {
  const navigate = useNavigate();
  const { wishlistItems, loading, removeFromWishlist, refreshWishlist, actionLoading } = useWishlist();
  const { addToCart } = useCart();

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  // Scroll reveal
  useScrollReveal([wishlistItems, loading]);

  const handleAddToCart = async (product) => {
    const defaultVariant = Array.isArray(product.variants) && product.variants.length > 0
      ? (product.variants.find((v) => v.stockQuantity > 0) || product.variants[0])
      : null;
    const targetSize = defaultVariant ? defaultVariant.size : (product.size || 'Standard');
    const targetVariantId = defaultVariant ? defaultVariant.id : null;
    await addToCart(product.id, 1, targetSize, targetVariantId);
  };

  return (
    <div className="wishlist-view-page">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <div className="wishlist-breadcrumb">
          <Link to="/">Home</Link>
          <i className="bi bi-chevron-right"></i>
          <Link to="/shop">Shop</Link>
          <i className="bi bi-chevron-right"></i>
          <span className="current">Saved Wishlist</span>
        </div>

        {/* Header */}
        <div className="wishlist-header-row">
          <h1 className="wishlist-main-title">My Saved Wishlist</h1>
          <p className="wishlist-sub-desc">
            Your personal selection of favorite sustainable coir products.
          </p>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="row g-4 my-2">
            {[1, 2, 3, 4].map((n) => (
              <div className="col-12 col-sm-6 col-lg-3" key={n}>
                <div className="skeleton-card">
                  <div className="skeleton-box skeleton-img"></div>
                  <div className="skeleton-box skeleton-line w-50"></div>
                  <div className="skeleton-box skeleton-line w-75"></div>
                  <div className="d-flex justify-content-between mt-auto pt-2">
                    <div className="skeleton-box skeleton-line w-25"></div>
                    <div className="skeleton-box skeleton-line w-25"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : wishlistItems.length > 0 ? (
          /* Active Grid */
          <div className="row g-4">
            {wishlistItems.map((product) => {
              const imageSrc = resolveProductImage(product.image);
              return (
                <div className="col-12 col-sm-6 col-lg-3 reveal-on-scroll" key={product.id}>
                  <div className="wishlist-card-modern">
                    <Link to={`/product/${product.id}`} className="wishlist-img-wrap" aria-label={`View ${product.name}`}>
                      <img
                        src={imageSrc}
                        alt={product.name}
                        className="wishlist-img-thumb"
                        loading="lazy"
                      />
                    </Link>

                    <div className="wishlist-card-body">
                      <span className="wishlist-category-tag">
                        {product.categoryName || 'Sustainable'}
                      </span>

                      <Link to={`/product/${product.id}`} className="wishlist-item-title">
                        {product.name}
                      </Link>

                      <div className="wishlist-price-block">
                        <span className="wishlist-price-val">
                          {product.hasVariants && product.minPrice !== undefined && product.maxPrice !== undefined && product.minPrice !== product.maxPrice
                            ? `From ₹${Number(product.minPrice).toFixed(0)}`
                            : `₹${Number(product.minPrice || product.price).toFixed(0)}`}
                        </span>
                        {product.oldPrice && (
                          <span className="wishlist-price-old">
                            ₹{Number(product.oldPrice).toFixed(0)}
                          </span>
                        )}
                      </div>

                      <div className="wishlist-actions-bar">
                        <button
                          type="button"
                          className="wishlist-btn-add"
                          onClick={() => handleAddToCart(product)}
                        >
                          <i className="bi bi-cart-plus me-1"></i> Add to Cart
                        </button>

                        <button
                          type="button"
                          className="wishlist-btn-del"
                          onClick={() => removeFromWishlist(product.id)}
                          disabled={actionLoading}
                          title="Remove from Wishlist"
                          aria-label={`Remove ${product.name} from wishlist`}
                        >
                          <i className="bi bi-trash3"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="wishlist-empty-panel">
            <div className="wishlist-empty-icon">
              <i className="bi bi-heart"></i>
            </div>
            <h2 className="wishlist-empty-title">Your Wishlist is Empty</h2>
            <p className="wishlist-empty-desc">
              Save your favorite natural coir mats, plant pots, landscape rolls, and garden liners here to keep track of items you love.
            </p>
            <button
              className="btn-gogreen-primary"
              onClick={() => navigate('/shop')}
            >
              <i className="bi bi-shop"></i> Explore Catalog
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Wishlist;
