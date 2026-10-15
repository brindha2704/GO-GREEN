import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { resolveProductImage } from '../../utils/imageHelper';
import '../../styles/product-card.css';

function ProductCard({ product }) {
  const { addToCart, actionLoading } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [heartPopping, setHeartPopping] = useState(false);

  if (!product) return null;

  const {
    id,
    name,
    price,
    oldPrice,
    discount,
    rating = 4.5,
    reviewsCount = 0,
    inStock = true,
    stockQuantity,
    categoryName,
    image,
    images = [],
    size = 'Standard',
    hasVariants,
    variants = [],
    minPrice,
    maxPrice,
  } = product;

  const isAvailable = Boolean(inStock) && (stockQuantity === null || stockQuantity === undefined || stockQuantity > 0);
  const wished = isWishlisted(id);
  const resolvedPrimarySrc = resolveProductImage(image || (images && images[0]));
  const hasSecondaryImage = Array.isArray(images) && images.length > 1 && Boolean(images[1]);
  const resolvedSecondarySrc = hasSecondaryImage ? resolveProductImage(images[1]) : null;

  const handleAddToCartClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAvailable || actionLoading || isAdding) return;

    try {
      setIsAdding(true);
      const defaultVariant = Array.isArray(variants) && variants.length > 0
        ? (variants.find((v) => v.stockQuantity > 0) || variants[0])
        : null;
      const targetSize = defaultVariant ? defaultVariant.size : size;
      const targetVariantId = defaultVariant ? defaultVariant.id : null;

      const res = await addToCart(id, 1, targetSize, targetVariantId);
      if (res && res.success) {
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1600);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartPopping(true);
    setTimeout(() => setHeartPopping(false), 500);
    toggleWishlist(id);
  };

  return (
    <div className="product-card-wrapper h-100">
      <div className="product-card-modern">
        {/* Card Header & Media with Image Switching on Hover */}
        <div className="product-card-thumb-wrap">
          <Link to={`/product/${id}`} className="product-card-img-link" aria-label={`View details for ${name}`}>
            <img
              src={resolvedPrimarySrc}
              alt={name}
              className={`product-card-thumb product-card-thumb-primary ${hasSecondaryImage ? 'has-secondary' : ''}`}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = resolveProductImage(null);
              }}
            />
            {hasSecondaryImage && (
              <img
                src={resolvedSecondarySrc}
                alt={`${name} alternative angle`}
                className="product-card-thumb product-card-thumb-secondary"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = resolveProductImage(null);
                }}
              />
            )}
          </Link>

          {/* Floating Badges */}
          <div className="product-card-badges">
            {discount && (
              <span className="badge-discount-coral">
                {discount}
              </span>
            )}
            {!isAvailable && (
              <span className="badge-stock-out">
                Out of Stock
              </span>
            )}
          </div>

          {/* Wishlist Floating Button with Micro-Animation */}
          <button
            type="button"
            className={`product-card-wishlist-action ${wished ? 'active' : ''} ${heartPopping ? 'heart-popping' : ''}`}
            onClick={handleWishlistClick}
            aria-label={wished ? `Remove ${name} from Wishlist` : `Add ${name} to Wishlist`}
            title={wished ? 'Remove from Wishlist' : 'Add to Wishlist'}
          >
            <i className={`bi ${wished ? 'bi-heart-fill' : 'bi-heart'}`}></i>
          </button>
        </div>

        {/* Card Content Body */}
        <div className="product-card-info">
          {categoryName && (
            <span className="product-card-category">
              {categoryName}
            </span>
          )}

          <h5 className="product-card-title-wrap mb-1">
            <Link to={`/product/${id}`} className="product-card-title">
              {name}
            </Link>
          </h5>

          {/* Star Rating Display */}
          <div className="product-card-rating">
            <div className="product-card-rating-stars text-warning d-flex align-items-center me-1 gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <i
                  key={star}
                  className={`bi bi-star-fill ${
                    star <= Math.round(Number(rating) || 5) ? 'text-warning' : 'text-muted opacity-25'
                  }`}
                  style={{ fontSize: '0.78rem' }}
                ></i>
              ))}
            </div>
            <span className="product-card-rating-count">({reviewsCount || 24})</span>
            <span className="product-card-eco-tag ms-auto">
              🌿 100% Coir
            </span>
          </div>

          {/* Price & Quick Add Footer */}
          <div className="product-card-bottom">
            <div className="product-card-prices">
              <span className="product-card-price-current">
                {hasVariants && minPrice !== undefined && maxPrice !== undefined && minPrice !== maxPrice
                  ? `From ₹${Number(minPrice).toFixed(0)}`
                  : `₹${Number(minPrice || price).toFixed(0)}`}
              </span>
              {oldPrice && (
                <span className="product-card-price-old">
                  ₹{Number(oldPrice).toFixed(0)}
                </span>
              )}
            </div>

            {/* Animated Add to Cart Button */}
            <button
              type="button"
              className={`product-card-btn-add ${!isAvailable ? 'disabled' : ''} ${justAdded ? 'btn-added' : ''} ${isAdding ? 'btn-loading' : ''}`}
              onClick={handleAddToCartClick}
              disabled={!isAvailable || actionLoading || isAdding}
              title={isAvailable ? 'Add to Shopping Cart' : 'Currently Unavailable'}
              aria-label={isAvailable ? `Add ${name} to Cart` : `${name} is unavailable`}
            >
              {isAdding ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
              ) : justAdded ? (
                <>
                  <i className="bi bi-check2"></i>
                  <span>Added!</span>
                </>
              ) : (
                <>
                  <i className="bi bi-bag-plus"></i>
                  <span>{isAvailable ? 'Add' : 'Out'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
