import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchProductById } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { resolveImageGallery } from '../../utils/imageHelper';
import usePolling from '../../hooks/usePolling';
import '../../styles/coir-mat-product.css';

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, actionLoading } = useCart();
  const { isWishlisted, toggleWishlist, actionLoading: wishlistLoading } = useWishlist();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Gallery state
  const [images, setImages] = useState([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Selection states
  const [selectedSize, setSelectedSize] = useState('Medium');
  const [selectedMaterial, setSelectedMaterial] = useState('Natural Coconut Coir');
  const [quantity, setQuantity] = useState(1);

  // Botanic House Line Accordions state (Reference 3)
  const [openAccordions, setOpenAccordions] = useState({
    details: true,
    included: false,
    care: false,
    delivery: false,
  });

  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Load product from backend API
  const loadProduct = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      setError(null);
      const data = await fetchProductById(id);

      setProduct(data);
      const gallery = resolveImageGallery(data.images, data.image);
      setImages(gallery);
      if (!isBackground) {
        setActiveImageIndex(0);
        if (data.variants && data.variants.length > 0) {
          const initialVar = data.variants.find((v) => v.stockQuantity > 0) || data.variants[0];
          setSelectedSize(initialVar.size);
        } else if (data.size) {
          setSelectedSize(data.size);
        }
      }
    } catch (err) {
      console.error('Error fetching product details:', err);
      if (!isBackground) {
        setError(err.message || 'Product not found or failed to load.');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    loadProduct(false);

    const handleProductChanged = () => {
      loadProduct(true);
    };

    window.addEventListener('gogreen:products-changed', handleProductChanged);
    return () => {
      window.removeEventListener('gogreen:products-changed', handleProductChanged);
    };
  }, [loadProduct]);

  // Periodic polling & event sync for live admin updates
  usePolling(() => {
    loadProduct(true);
  }, 5000);

  const hasVariants = Boolean(product?.variants && product.variants.length > 0);
  const currentVariant = hasVariants
    ? (product.variants.find((v) => v.size === selectedSize) || product.variants[0])
    : null;

  const handleAddToCart = async () => {
    if (!product) return;
    await addToCart(product.id, quantity, selectedSize, currentVariant?.id);
  };

  const handleBuyNow = async () => {
    if (!product) return;
    const res = await addToCart(product.id, quantity, selectedSize, currentVariant?.id);
    if (res.success) {
      navigate('/cart');
    }
  };

  if (loading) {
    return (
      <div className="product-detail-view d-flex align-items-center justify-content-center">
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading product...</span>
          </div>
          <p className="text-muted mt-3">Retrieving product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-detail-view">
        <div className="container py-5 text-center">
          <div className="alert alert-warning d-inline-block p-5 rounded-4 shadow-sm" role="alert">
            <i className="bi bi-exclamation-triangle-fill fs-1 text-warning d-block mb-3"></i>
            <h3 className="fw-bold">Product Not Found</h3>
            <p className="text-muted mb-4">{error || 'The requested product could not be found in our catalog.'}</p>
            <Link to="/shop" className="btn-gogreen-primary">
              <i className="bi bi-arrow-left"></i> Return to Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const activePrice = currentVariant ? currentVariant.price : Number(product.price);
  const activeOldPrice = currentVariant
    ? currentVariant.oldPrice
    : (product.oldPrice ? Number(product.oldPrice) : null);
  const activeDiscount = currentVariant ? currentVariant.discount : product.discount;
  const activeStock = currentVariant
    ? currentVariant.stockQuantity
    : (product.stockQuantity !== null && product.stockQuantity !== undefined ? parseInt(product.stockQuantity, 10) : (product.inStock ? 50 : 0));
  const isAvailable = currentVariant
    ? (currentVariant.stockQuantity > 0 && currentVariant.isActive)
    : Boolean(product.inStock && activeStock > 0);
  const maxStock = Math.max(1, activeStock || 1);

  const availableSizes = hasVariants
    ? product.variants.map((v) => v.size)
    : [product.size || 'Standard'];
  const availableMaterials = ['Natural Coconut Coir', 'Latex Reinforced Base', 'Woven Border'];

  return (
    <div className="product-detail-view">
      <div className="container">
        {/* Breadcrumb Navigation (Reference 3: Botanic House) */}
        <div className="product-detail-breadcrumb">
          <Link to="/">Home</Link>
          <i className="bi bi-chevron-right"></i>
          <Link to="/shop">Shop Catalog</Link>
          {product.categorySlug && (
            <>
              <i className="bi bi-chevron-right"></i>
              <Link to={`/shop?category=${product.categorySlug}`}>
                {product.categoryName || product.categorySlug}
              </Link>
            </>
          )}
          <i className="bi bi-chevron-right"></i>
          <span className="active-name">{product.name}</span>
        </div>

        {/* Main Product Card */}
        <div className="product-main-container">
          <div className="row g-5 align-items-start">
            {/* Gallery Column (Reference 3: Square gallery with < > arrows) */}
            <div className="col-12 col-lg-6">
              <div className="product-gallery-modern">
                {/* Main Image Viewport */}
                <div className="product-main-viewport">
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="product-gallery-arrow product-gallery-prev"
                        onClick={() => setActiveImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                        aria-label="Previous image"
                      >
                        <i className="bi bi-chevron-left"></i>
                      </button>
                      <button
                        type="button"
                        className="product-gallery-arrow product-gallery-next"
                        onClick={() => setActiveImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                        aria-label="Next image"
                      >
                        <i className="bi bi-chevron-right"></i>
                      </button>
                    </>
                  )}

                  <img
                    src={images[activeImageIndex] || images[0]}
                    alt={product.name}
                    className="product-main-img"
                  />

                  {product.discount && (
                    <span className="product-gallery-discount">
                      {product.discount}
                    </span>
                  )}
                </div>

                {/* Thumbnails Row */}
                {images.length > 1 && (
                  <div className="product-thumbs-row">
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`product-thumb-btn ${activeImageIndex === idx ? 'active' : ''}`}
                        onClick={() => setActiveImageIndex(idx)}
                        aria-label={`Select product image ${idx + 1}`}
                      >
                        <img src={img} alt="" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Product Details Column (Reference 3: Botanic House Layout) */}
            <div className="col-12 col-lg-6 product-info-col">
              {product.categoryName && (
                <span className="product-category-pill">{product.categoryName}</span>
              )}

              {/* Title with Serif font-display (Reference 3) */}
              <h1 className="product-detail-title font-display">{product.name}</h1>

              {/* Rating & Stock Status */}
              <div className="product-meta-row mb-3">
                <div className="product-stars text-warning">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <i
                      key={star}
                      className={
                        (Number(product.rating) || 4.5) >= star
                          ? 'bi bi-star-fill'
                          : (Number(product.rating) || 4.5) >= star - 0.5
                          ? 'bi bi-star-half'
                          : 'bi bi-star'
                      }
                    ></i>
                  ))}
                </div>
                <span className="product-rating-val">{Number(product.rating || 4.5).toFixed(1)}</span>
                <span className="product-reviews-val">Reviews ({product.reviewsCount || 58})</span>
                <span className={`product-stock-pill ms-auto ${isAvailable ? '' : 'text-danger bg-danger-subtle border-danger-subtle'}`}>
                  {isAvailable ? (
                    <>
                      <i className="bi bi-check-circle-fill text-success me-1"></i>
                      In Stock ({activeStock} available)
                    </>
                  ) : (
                    <>
                      <i className="bi bi-x-circle-fill text-danger me-1"></i>
                      Out of Stock
                    </>
                  )}
                </span>
              </div>

              {/* Short Description */}
              <p className="product-short-desc">
                {product.shortDescription || product.description}
              </p>

              {/* Care & Botanical Attribute Badges (Reference 3 & 5) */}
              <div className="product-care-badges-wrap d-flex flex-wrap gap-2 mb-4">
                <div className="badge-care-attribute">
                  <i className="bi bi-tree text-primary"></i>
                  <span>100% Organic Coir</span>
                </div>
                <div className="badge-care-attribute">
                  <i className="bi bi-shield-check text-primary"></i>
                  <span>All-Weather Proof</span>
                </div>
                <div className="badge-care-attribute">
                  <i className="bi bi-recycle text-primary"></i>
                  <span>Biodegradable</span>
                </div>
                <div className="badge-care-attribute">
                  <i className="bi bi-box-seam text-primary"></i>
                  <span>Plastic-Free Delivery</span>
                </div>
              </div>

              {/* Price Row with Size-Specific Price & Discount */}
              <div className="product-price-box mb-4">
                <span className="product-current-price-lg">
                  ₹{Number(activePrice).toFixed(0)}
                </span>
                {activeOldPrice && (
                  <span className="product-old-price-lg">
                    ₹{Number(activeOldPrice).toFixed(0)}
                  </span>
                )}
                {activeDiscount && (
                  <span className="badge-discount-coral ms-auto">
                    Save {activeDiscount}
                  </span>
                )}
                {activeOldPrice && activeOldPrice > activePrice && (
                  <span className="badge bg-success-subtle text-success ms-2 small fw-semibold">
                    Save ₹{(activeOldPrice - activePrice).toFixed(0)}
                  </span>
                )}
              </div>

              {/* Size Selector Chips */}
              <div className="product-sizes-section mb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="product-section-label mb-0">Select Dimension / Size:</label>
                  {currentVariant && (
                    <span className="small text-muted">
                      Active: <strong className="text-dark">{selectedSize}</strong> • ₹{Number(activePrice).toFixed(0)}
                    </span>
                  )}
                </div>
                <div className="product-size-chips">
                  {availableSizes.map((sz) => {
                    const v = hasVariants ? product.variants.find((item) => item.size === sz) : null;
                    const isSelected = selectedSize === sz;
                    const isOutOfStock = v && v.stockQuantity <= 0;
                    return (
                      <button
                        key={sz}
                        type="button"
                        className={`product-size-chip ${isSelected ? 'active' : ''} ${isOutOfStock ? 'opacity-50 text-decoration-line-through' : ''}`}
                        onClick={() => {
                          setSelectedSize(sz);
                          if (v && v.stockQuantity > 0 && quantity > v.stockQuantity) {
                            setQuantity(v.stockQuantity);
                          }
                        }}
                        title={v ? `Size ${sz}: ₹${Number(v.price).toFixed(0)}${isOutOfStock ? ' (Out of stock)' : ''}` : sz}
                      >
                        <span>{sz}</span>
                        {v && (
                          <span className="ms-1 small fw-normal opacity-75">
                            • ₹{Number(v.price).toFixed(0)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Material Selector */}
              <div className="product-sizes-section mb-3">
                <label className="product-section-label">Material Finish:</label>
                <div className="product-size-chips">
                  {availableMaterials.map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      className={`product-size-chip ${selectedMaterial === mat ? 'active' : ''}`}
                      onClick={() => setSelectedMaterial(mat)}
                    >
                      {mat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="product-quantity-row mb-4">
                <span className="product-section-label mb-0">Quantity:</span>
                <div className="product-qty-stepper">
                  <button
                    type="button"
                    className="product-qty-btn"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={!isAvailable || quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="product-qty-value">{quantity}</span>
                  <button
                    type="button"
                    className="product-qty-btn"
                    onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                    disabled={!isAvailable || quantity >= maxStock}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* CTA Action Buttons (Reference 3: Terracotta pill + Circular heart button) */}
              <div className="product-actions-group d-flex align-items-center gap-3 mb-4">
                <button
                  type="button"
                  className={`btn-terracotta flex-grow-1 ${!isAvailable ? 'disabled' : ''}`}
                  onClick={handleAddToCart}
                  disabled={actionLoading || !isAvailable}
                >
                  <i className={`bi ${isAvailable ? 'bi-bag-plus' : 'bi-x-circle'}`}></i>
                  <span>{isAvailable ? 'ADD TO CART' : 'OUT OF STOCK'}</span>
                </button>

                <button
                  type="button"
                  className={`btn-circle-heart ${wishlisted ? 'is-active' : ''}`}
                  onClick={() => toggleWishlist(product.id)}
                  disabled={wishlistLoading}
                  title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                  aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                >
                  <i className={`bi ${wishlisted ? 'bi-heart-fill' : 'bi-heart'}`}></i>
                </button>

                <button
                  type="button"
                  className={`product-btn-buy ${!isAvailable ? 'disabled' : ''}`}
                  onClick={handleBuyNow}
                  disabled={actionLoading || !isAvailable}
                >
                  <i className="bi bi-lightning-fill"></i>
                  <span>Buy Now</span>
                </button>
              </div>

              {/* Eco Trust Highlights Bar */}
              <div className="product-eco-bar mb-4">
                <div className="product-eco-item">
                  <i className="bi bi-tree"></i>
                  <span>100% Coconut Coir</span>
                </div>
                <div className="product-eco-item">
                  <i className="bi bi-recycle"></i>
                  <span>Biodegradable</span>
                </div>
                <div className="product-eco-item">
                  <i className="bi bi-truck"></i>
                  <span>Plastic-Free Delivery</span>
                </div>
              </div>

              {/* Botanic House Line Accordions (Reference 3) */}
              <div className="botanic-accordions-container">
                {/* Accordion 1: Details & Specifications */}
                <div className={`botanic-accordion-item ${openAccordions.details ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="botanic-accordion-header"
                    onClick={() => toggleAccordion('details')}
                  >
                    <span>Details & Specifications</span>
                    <i className={`bi bi-chevron-down botanic-accordion-icon`}></i>
                  </button>
                  {openAccordions.details && (
                    <div className="botanic-accordion-body">
                      <table className="product-specs-table">
                        <tbody>
                          <tr>
                            <th>Dimensions</th>
                            <td>{product.length || 'Standard'} × {product.breadth || 'Standard'}</td>
                          </tr>
                          <tr>
                            <th>Material</th>
                            <td>{selectedMaterial}</td>
                          </tr>
                          <tr>
                            <th>Selected Size</th>
                            <td>{selectedSize}</td>
                          </tr>
                          <tr>
                            <th>Application Type</th>
                            <td>{product.type || 'Indoor & Outdoor Residential / Commercial'}</td>
                          </tr>
                          <tr>
                            <th>Eco Certification</th>
                            <td>100% Organic, Biodegradable & Compostable</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Accordion 2: What's Included */}
                <div className={`botanic-accordion-item ${openAccordions.included ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="botanic-accordion-header"
                    onClick={() => toggleAccordion('included')}
                  >
                    <span>What's Included</span>
                    <i className={`bi bi-chevron-down botanic-accordion-icon`}></i>
                  </button>
                  {openAccordions.included && (
                    <div className="botanic-accordion-body">
                      <ul className="mb-0 ps-3">
                        <li>1× Authentic handcrafted {product.name} ({selectedSize})</li>
                        <li>Zero-waste botanical product care guide card</li>
                        <li>100% recycled biodegradable kraft paper packaging with paper tape</li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Accordion 3: Care & Maintenance */}
                <div className={`botanic-accordion-item ${openAccordions.care ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="botanic-accordion-header"
                    onClick={() => toggleAccordion('care')}
                  >
                    <span>Care & Maintenance</span>
                    <i className={`bi bi-chevron-down botanic-accordion-icon`}></i>
                  </button>
                  {openAccordions.care && (
                    <div className="botanic-accordion-body">
                      <p className="mb-2">
                        Natural coir fibers require minimal maintenance. Simply shake or vacuum gently to remove collected dust and mud.
                      </p>
                      <p className="mb-0">
                        When exposed to heavy rain, allow to air-dry in a shaded ventilated space. When retired, shred and add directly to your garden compost for natural mulch!
                      </p>
                    </div>
                  )}
                </div>

                {/* Accordion 4: Delivery & Sustainable Returns */}
                <div className={`botanic-accordion-item ${openAccordions.delivery ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="botanic-accordion-header"
                    onClick={() => toggleAccordion('delivery')}
                  >
                    <span>Delivery & Sustainable Returns</span>
                    <i className={`bi bi-chevron-down botanic-accordion-icon`}></i>
                  </button>
                  {openAccordions.delivery && (
                    <div className="botanic-accordion-body">
                      <p className="mb-2">
                        Orders are dispatched within 24 hours via carbon-neutral postal carriers. Standard delivery takes 2–4 business days across India.
                      </p>
                      <p className="mb-0">
                        We offer a 30-day eco guarantee. If your product does not meet expectations, we accept returns in original recyclable packaging with full refund.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;
