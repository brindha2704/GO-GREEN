import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import ProductSlider from '../../components/customer/ProductSlider';
import CategorySlider from '../../components/customer/CategorySlider';
import { fetchCategories, fetchProducts } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { resolveProductImage } from '../../utils/imageHelper';
import usePolling from '../../hooks/usePolling';
import useScrollReveal from '../../hooks/useScrollReveal';
import coirMat1 from '../../assets/images/coir-mat-1.jpg';
import coirPot1 from '../../assets/images/coir-pot-1.jpg';
import '../../styles/home.css';

function Home() {
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedHeroCategory, setSelectedHeroCategory] = useState('all');
  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Cart & Wishlist integration for Showstopper Section
  const { addToCart, actionLoading: cartLoading } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  // Showstopper carousel state (Reference 5)
  const [showstopperIndex, setShowstopperIndex] = useState(0);

  // Newsletter local state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const loadHomeData = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      setError(null);

      // Fetch dynamic categories and catalog products (newest first from PostgreSQL)
      const [cats, prodsData] = await Promise.all([
        fetchCategories(),
        fetchProducts({ limit: 100, sort: 'newest' }),
      ]);

      setCategories(cats || []);
      setAllProducts(prodsData.products || []);
    } catch (err) {
      console.error('Failed to load Home data:', err);
      if (!isBackground) {
        setError(err.message || 'Unable to load products from server.');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadHomeData(false);

    const handleDataChanged = () => {
      loadHomeData(true);
    };

    window.addEventListener('gogreen:products-changed', handleDataChanged);
    window.addEventListener('gogreen:categories-changed', handleDataChanged);

    return () => {
      window.removeEventListener('gogreen:products-changed', handleDataChanged);
      window.removeEventListener('gogreen:categories-changed', handleDataChanged);
    };
  }, [loadHomeData]);

  // Tab visibility detection to pause carousel when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Periodic polling & event sync for live admin updates
  usePolling(() => {
    loadHomeData(true);
  }, 5000);

  // Native IntersectionObserver scroll animation
  useScrollReveal([categories, allProducts, loading]);

  // Multiple Product Slider Data Segmentation (dynamic from PostgreSQL)
  const featuredList = useMemo(() => {
    const featured = allProducts.filter((p) => Boolean(p.isFeatured));
    if (featured.length > 0) return featured;
    // Fallback: If no products explicitly flagged as featured, show latest products
    return [...allProducts]
      .sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return (b.id || 0) - (a.id || 0);
      })
      .slice(0, 8);
  }, [allProducts]);

  const bestSellersList = useMemo(() => {
    // Sort by review count * rating
    return [...allProducts]
      .sort((a, b) => {
        const scoreA = (Number(a.rating) || 4.5) * (Number(a.reviewsCount) || 1);
        const scoreB = (Number(b.rating) || 4.5) * (Number(b.reviewsCount) || 1);
        return scoreB - scoreA;
      })
      .slice(0, 8);
  }, [allProducts]);

  const newArrivalsList = useMemo(() => {
    // Sort by created_at or highest ID descending (newest first)
    return [...allProducts]
      .sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return (b.id || 0) - (a.id || 0);
      })
      .slice(0, 8);
  }, [allProducts]);

  const trendingList = useMemo(() => {
    // Highlight items with discounts or top popularity
    const discounted = allProducts.filter((p) => p.discount);
    if (discounted.length > 0) return discounted;
    return allProducts.slice(0, 8);
  }, [allProducts]);

  const recommendedList = useMemo(() => {
    // Curated cross-category essentials
    if (allProducts.length > 4) {
      return allProducts.slice(2, 10);
    }
    return allProducts.slice(0, 8);
  }, [allProducts]);

  // Filter eligible hero products by selected category
  const activeHeroPool = allProducts;
  const filteredHeroProducts = selectedHeroCategory === 'all'
    ? activeHeroPool
    : activeHeroPool.filter((p) =>
        p.categorySlug === selectedHeroCategory ||
        p.categoryName?.toLowerCase() === selectedHeroCategory.toLowerCase() ||
        String(p.categoryId) === String(selectedHeroCategory)
      );

  const heroCount = filteredHeroProducts.length;
  const currentHeroProduct = heroCount > 0
    ? (filteredHeroProducts[heroIndex % heroCount] || filteredHeroProducts[0])
    : null;

  // Auto-advance hero carousel every 5 seconds (pauses on hover, hidden tab, reduced motion)
  useEffect(() => {
    const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isHeroPaused || isTabHidden || prefersReducedMotion || heroCount <= 1) {
      return;
    }

    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroCount);
    }, 5000);

    return () => clearInterval(timer);
  }, [isHeroPaused, isTabHidden, heroCount]);

  const handleCategorySelect = (slug) => {
    setSelectedHeroCategory(slug);
    setHeroIndex(0);
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setNewsletterSubscribed(true);
      setNewsletterEmail('');
    }
  };

  // Showstopper product list (Reference 5 carousel)
  const showstopperList = useMemo(() => {
    if (featuredList.length > 0) return featuredList;
    if (allProducts.length > 0) return allProducts;
    return [];
  }, [featuredList, allProducts]);

  const currentShowstopper = showstopperList.length > 0
    ? (showstopperList[showstopperIndex % showstopperList.length] || showstopperList[0])
    : null;
  const isShowstopperWishlisted = currentShowstopper?.id ? isWishlisted(currentShowstopper.id) : false;
  const isShowstopperAvailable = Boolean(currentShowstopper?.inStock !== false && (currentShowstopper?.stockQuantity === null || currentShowstopper?.stockQuantity === undefined || currentShowstopper?.stockQuantity > 0));

  return (
    <div className="home-page">
      {/* =========================================================
          SECTION 1: PREMIUM HERO BANNER (Razorpay & PlantZone Inspired)
          ========================================================= */}
      <section className="hero-section position-relative overflow-hidden">
        {/* Subtle Decorative Floating Leaves in Background */}
        <div className="hero-deco-shapes" aria-hidden="true">
          <span className="hero-deco-leaf leaf-1">🍃</span>
          <span className="hero-deco-leaf leaf-2">🌱</span>
          <span className="hero-deco-circle circle-1"></span>
          <span className="hero-deco-circle circle-2"></span>
        </div>

        <div className="container position-relative z-1">
          {/* Collection Category Pills Displayed Above Main Hero Section */}
          <div className="hero-category-selector justify-content-center justify-content-lg-start mb-4" role="tablist" aria-label="Filter hero showcase by collection">
            <button
              type="button"
              className={`hero-cat-pill-btn ${selectedHeroCategory === 'all' ? 'active' : ''}`}
              onClick={() => handleCategorySelect('all')}
              role="tab"
              aria-selected={selectedHeroCategory === 'all'}
            >
              <span>All Collections</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id || cat.slug}
                type="button"
                className={`hero-cat-pill-btn ${selectedHeroCategory === cat.slug ? 'active' : ''}`}
                onClick={() => handleCategorySelect(cat.slug)}
                role="tab"
                aria-selected={selectedHeroCategory === cat.slug}
              >
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          <div className="row align-items-center g-5">
            {/* Left Column: Headlines & Actions with Staggered Entrance */}
            <div className="col-lg-7 text-center text-lg-start">
              <div className="hero-pill hero-anim-stagger-1">
                <span className="hero-pill-icon">🌱</span>
                <span>Sustainable Living Begins at Home</span>
              </div>

              {/* Two-Tone Headline */}
              <h1 className="hero-headline hero-anim-stagger-2">
                Better Living, <span className="accent-green">create a green future</span>
              </h1>

              <p className="hero-subheading hero-anim-stagger-3">
                Bring nature's beauty home with our curated coconut coir mats, breathable plant pots,
                and sustainable landscape essentials engineered for everyday eco-conscious living.
              </p>

              {/* Dual Animated CTAs */}
              <div className="hero-actions hero-anim-stagger-4 justify-content-center justify-content-lg-start align-items-center">
                <Link to="/shop" className="btn-explore-shop">
                  <span>Explore Shop</span>
                  <i className="bi bi-arrow-right"></i>
                </Link>

                <a href="#why-coir-matters" className="hero-watch-btn">
                  <span className="hero-play-icon-circle">
                    <i className="bi bi-play-fill"></i>
                  </span>
                  <span>Our Eco Story</span>
                </a>
              </div>

              {/* Trust highlights */}
              <div className="hero-trust-row hero-anim-stagger-5 justify-content-center justify-content-lg-start">
                <div className="hero-trust-item">
                  <i className="bi bi-shield-check"></i>
                  <span>Zero Plastics</span>
                </div>
                <div className="hero-trust-item">
                  <i className="bi bi-tree"></i>
                  <span>Naturally Durable</span>
                </div>
                <div className="hero-trust-item">
                  <i className="bi bi-flower1"></i>
                  <span>Chemical Free</span>
                </div>
              </div>
            </div>

            {/* Right Column: Dynamic Hero Visual Showcase */}
            <div className="col-lg-5 hero-anim-stagger-3">
              {/* Interactive Showcase Card */}
              <div
                className="hero-visual-card position-relative"
                onMouseEnter={() => setIsHeroPaused(true)}
                onMouseLeave={() => setIsHeroPaused(false)}
              >
                {/* Soft Mint Ambient Glow with Breathing Pulse */}
                <div className="hero-ambient-glow"></div>

                {loading && !currentHeroProduct ? (
                  <div className="hero-visual-empty">
                    <div className="spinner-border text-success" role="status">
                      <span className="visually-hidden">Loading collection...</span>
                    </div>
                    <span className="small text-muted mt-2">Loading botanical showcase...</span>
                  </div>
                ) : !currentHeroProduct ? (
                  <div className="hero-visual-empty text-center p-4">
                    <span className="fs-1 mb-2">🌿</span>
                    <h6 className="fw-bold text-dark mb-1">
                      {selectedHeroCategory === 'all' ? 'No products currently available' : 'No products in this collection'}
                    </h6>
                    <p className="small text-muted mb-3">
                      {selectedHeroCategory === 'all'
                        ? 'Our artisans are crafting fresh eco-friendly coir collections.'
                        : 'Please select another category or view all products.'}
                    </p>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-success rounded-pill px-3"
                      onClick={() => handleCategorySelect('all')}
                    >
                      View All Collections
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="hero-slider-stage position-relative">
                      <Link
                        to={`/product/${currentHeroProduct.id}`}
                        className="hero-visual-img-wrap text-decoration-none d-block"
                      >
                        <img
                          key={currentHeroProduct.id}
                          src={resolveProductImage(currentHeroProduct.image)}
                          alt={currentHeroProduct.name}
                          className="hero-visual-img hero-slide-fade"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = coirMat1;
                          }}
                        />
                      </Link>

                      {/* On-image Previous/Next Arrow Controls */}
                      {heroCount > 1 && (
                        <>
                          <button
                            type="button"
                            className="hero-slider-overlay-arrow hero-slider-prev"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setHeroIndex((prev) => (prev === 0 ? heroCount - 1 : prev - 1));
                            }}
                            aria-label="Previous product image"
                            title="Previous product image"
                          >
                            <i className="bi bi-chevron-left"></i>
                          </button>

                          <button
                            type="button"
                            className="hero-slider-overlay-arrow hero-slider-next"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setHeroIndex((prev) => (prev + 1) % heroCount);
                            }}
                            aria-label="Next product image"
                            title="Next product image"
                          >
                            <i className="bi bi-chevron-right"></i>
                          </button>
                        </>
                      )}
                    </div>

                    {/* Essential Slider Navigation Controls */}
                    {heroCount > 1 && (
                      <div className="hero-carousel-controls">
                        <div className="d-flex align-items-center gap-2">
                          <button
                            type="button"
                            className="hero-nav-arrow-btn"
                            onClick={() => setHeroIndex((prev) => (prev === 0 ? heroCount - 1 : prev - 1))}
                            aria-label="Previous product image"
                            title="Previous product image"
                          >
                            <i className="bi bi-chevron-left"></i>
                          </button>

                          <button
                            type="button"
                            className="hero-nav-arrow-btn"
                            onClick={() => setHeroIndex((prev) => (prev + 1) % heroCount)}
                            aria-label="Next product image"
                            title="Next product image"
                          >
                            <i className="bi bi-chevron-right"></i>
                          </button>

                          <span className="small text-muted fw-semibold ms-1">
                            {(heroIndex % heroCount) + 1} / {heroCount}
                          </span>
                        </div>

                        {/* Indicator Dots */}
                        <div className="hero-dots-wrap" role="tablist" aria-label="Product slides">
                          {filteredHeroProducts.slice(0, 8).map((prod, idx) => (
                            <button
                              key={prod.id || idx}
                              type="button"
                              className={`hero-dot-btn ${idx === (heroIndex % heroCount) ? 'active' : ''}`}
                              onClick={() => setHeroIndex(idx)}
                              aria-label={`Jump to slide ${idx + 1}`}
                              aria-selected={idx === (heroIndex % heroCount)}
                              role="tab"
                            />
                          ))}
                        </div>

                        {isHeroPaused && (
                          <span className="hero-pause-indicator">
                            <i className="bi bi-pause-fill me-1"></i>Paused
                          </span>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Backend Connection Error Banner if catalog failed to load */}
      {error && allProducts.length === 0 && !loading && (
        <div className="container my-4">
          <div className="alert alert-warning text-center rounded-4 p-4 shadow-sm" role="alert">
            <i className="bi bi-exclamation-triangle-fill fs-3 text-warning d-block mb-2"></i>
            <h5>Unable to load live catalog</h5>
            <p className="text-muted mb-0">{error}</p>
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 2: WHY PLANTS & COIR MATTER (Botanical Container)
          ========================================================= */}
      <section className="why-coir-matters-section" id="why-coir-matters">
        <div className="container">
          <div className="why-coir-banner-card reveal-on-scroll">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom border-success-subtle">
              <div>
                <h3 className="why-coir-heading mb-1 font-display">Why Plants & Coir Matter 🌿</h3>
                <p className="why-coir-sub mb-0 text-muted">
                  Bring life, clean air, and positivity to your home and the planet. Explore why every natural fiber counts.
                </p>
              </div>

              <div className="d-flex align-items-center gap-2 mt-2 mt-md-0">
                <button
                  type="button"
                  className="carousel-arrow-btn"
                  onClick={() => setShowstopperIndex((prev) => Math.max(0, prev - 1))}
                  aria-label="Previous insight"
                >
                  <i className="bi bi-chevron-left"></i>
                </button>
                <button
                  type="button"
                  className="carousel-arrow-btn active"
                  onClick={() => setShowstopperIndex((prev) => prev + 1)}
                  aria-label="Next insight"
                >
                  <i className="bi bi-chevron-right"></i>
                </button>
              </div>
            </div>

            {/* Botanical Mini Cards Grid */}
            <div className="row g-4">
              <div className="col-12 col-md-4">
                <div className="botanical-mini-card">
                  <div className="botanical-icon-wrap">
                    <i className="bi bi-wind"></i>
                  </div>
                  <h5 className="fw-bold text-dark mb-1">Bring Nature Home</h5>
                  <p className="small text-muted mb-0">
                    Fresh air, calm natural vibes, and a touch of breathable organic texture in every living space.
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-4">
                <div className="botanical-mini-card">
                  <div className="botanical-icon-wrap">
                    <i className="bi bi-recycle"></i>
                  </div>
                  <h5 className="fw-bold text-dark mb-1">Grow Green, Live Clean</h5>
                  <p className="small text-muted mb-0">
                    Absorbs excess water, aerates soil roots, and safely composts back into rich humus without toxic residues.
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-4">
                <div className="botanical-mini-card">
                  <div className="botanical-icon-wrap">
                    <i className="bi bi-shield-check"></i>
                  </div>
                  <h5 className="fw-bold text-dark mb-1">Zero Petroleum Plastics</h5>
                  <p className="small text-muted mb-0">
                    Replaces synthetic rubber mats and disposable plastic pots with 100% natural coconut husk fibers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 3: SHOP BY CATEGORY (Dynamic Category Slider)
          ========================================================= */}
      <CategorySlider categories={categories} loading={loading} />

      {/* =========================================================
          SECTION 4: MULTIPLE PRODUCT SLIDER A — FEATURED PRODUCTS
          ========================================================= */}
      <ProductSlider
        id="featured-products-slider"
        tag="Signature Picks"
        title="Featured Eco Collections"
        subtitle="Handcrafted, zero-plastic coconut coir essentials curated for conscious everyday living."
        products={featuredList}
        loading={loading}
        viewAllLink="/shop"
        viewAllText="View Full Catalog"
        autoSlide={true}
        autoSlideInterval={4600}
      />

      {/* =========================================================
          SECTION 5: MULTIPLE PRODUCT SLIDER B — BEST SELLERS
          ========================================================= */}
      <ProductSlider
        id="best-sellers-slider"
        tag="Customer Favorites"
        title="This Week's Best Sellers"
        subtitle="Our highest-rated customer favorites with proven performance, resilience, and verified reviews."
        products={bestSellersList}
        loading={loading}
        viewAllLink="/shop?sort=rating_desc"
        viewAllText="Top Rated Products"
        autoSlide={true}
        autoSlideInterval={5000}
      />

      {/* =========================================================
          SECTION 6: MULTIPLE PRODUCT SLIDER C — NEW ARRIVALS
          ========================================================= */}
      <ProductSlider
        id="new-arrivals-slider"
        tag="Fresh From Artisans"
        title="Fresh From the Soil — New Arrivals"
        subtitle="Newly crafted sustainable additions straight from our South Indian artisan cooperatives."
        products={newArrivalsList}
        loading={loading}
        viewAllLink="/shop?sort=newest"
        viewAllText="Explore New Additions"
        autoSlide={true}
        autoSlideInterval={5200}
      />

      {/* =========================================================
          SECTION 7: MEET THE SHOWSTOPPERS (Planternity Spotlight - Reference 5)
          ========================================================= */}
      <section className="showstoppers-section" id="showstoppers">
        <div className="container">
          <div className="text-center mb-5 reveal-on-scroll">
            <h2 className="planternity-headline font-display">
              Have you met your Soil-Mate?
            </h2>
            <p className="planternity-subheadline">
              Build your personal plant oasis as wonderful as nature itself.
            </p>
          </div>

          <div className="showstopper-card reveal-on-scroll">
            {currentShowstopper ? (
              <div className="row align-items-center g-5">
                <div className="col-lg-7">
                  <span className="showstopper-tag-upper">
                    MEET THE SHOWSTOPPERS
                  </span>

                  <div className="d-flex align-items-baseline gap-3 mb-2 flex-wrap">
                    <h3 className="showstopper-title-planternity mb-0">
                      {currentShowstopper?.name ? currentShowstopper.name.toUpperCase() : 'COIR ESSENTIAL'}
                    </h3>
                    <span className="showstopper-price-planternity">
                      | {currentShowstopper?.hasVariants && currentShowstopper.minPrice !== undefined && currentShowstopper.maxPrice !== undefined && currentShowstopper.minPrice !== currentShowstopper.maxPrice
                          ? `From ₹${Number(currentShowstopper.minPrice).toFixed(0)}`
                          : `₹${Number(currentShowstopper?.minPrice || currentShowstopper?.price || 0).toFixed(0)}`}
                    </span>
                  </div>

                  <div className="showstopper-size-sub mb-3">
                    Size: {currentShowstopper?.hasVariants && Array.isArray(currentShowstopper.variants) && currentShowstopper.variants.length > 0
                      ? `${currentShowstopper.variants.length} Sizes Available (${currentShowstopper.variants.map((v) => v.size).join(', ')})`
                      : (currentShowstopper?.size || 'Standard Fit')}
                  </div>

                  <p className="showstopper-desc">
                    {currentShowstopper?.description || 'Handcrafted sustainable coir crafted for enduring, eco-friendly spaces.'}
                  </p>

                  <div className="showstopper-attributes-grid-planternity mb-4">
                    <div className="planternity-badge-item">
                      <i className="bi bi-droplet-half planternity-badge-icon"></i>
                      <div>
                        <strong className="d-block text-dark">Weekly Aeration</strong>
                        <span className="small text-muted">High moisture retention & breathability</span>
                      </div>
                    </div>

                    <div className="planternity-badge-item">
                      <i className="bi bi-brightness-high planternity-badge-icon"></i>
                      <div>
                        <strong className="d-block text-dark">Low to Bright Light</strong>
                        <span className="small text-muted">All-weather UV-stable natural fibers</span>
                      </div>
                    </div>

                    <div className="planternity-badge-item">
                      <i className="bi bi-flower1 planternity-badge-icon"></i>
                      <div>
                        <strong className="d-block text-dark">Easy Care</strong>
                        <span className="small text-muted">Naturally mold & decay resistant</span>
                      </div>
                    </div>

                    <div className="planternity-badge-item">
                      <i className="bi bi-lightning-charge planternity-badge-icon"></i>
                      <div>
                        <strong className="d-block text-dark">Super Power</strong>
                        <span className="small text-muted">100% compostable & zero microplastics</span>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-3 flex-wrap pt-2">
                    <button
                      type="button"
                      className={`btn-planternity-add ${!isShowstopperAvailable ? 'disabled' : ''}`}
                      onClick={() => {
                        if (currentShowstopper?.id && isShowstopperAvailable) {
                          const defaultVar = Array.isArray(currentShowstopper.variants) && currentShowstopper.variants.length > 0
                            ? (currentShowstopper.variants.find((v) => v.stockQuantity > 0) || currentShowstopper.variants[0])
                            : null;
                          const targetSize = defaultVar ? defaultVar.size : (currentShowstopper.size || 'Standard');
                          const targetVariantId = defaultVar ? defaultVar.id : null;
                          addToCart(currentShowstopper.id, 1, targetSize, targetVariantId);
                        }
                      }}
                      disabled={cartLoading || !isShowstopperAvailable}
                    >
                      <i className={`bi ${isShowstopperAvailable ? 'bi-cart-plus' : 'bi-x-circle'} me-2`}></i>
                      <span>{isShowstopperAvailable ? 'ADD TO CART' : 'OUT OF STOCK'}</span>
                    </button>

                    <button
                      type="button"
                      className={`btn-planternity-wishlist ${isShowstopperWishlisted ? 'active' : ''}`}
                      onClick={() => currentShowstopper?.id && toggleWishlist(currentShowstopper.id)}
                    >
                      <i className={`bi ${isShowstopperWishlisted ? 'bi-heart-fill text-danger' : 'bi-heart'} me-2`}></i>
                      <span>{isShowstopperWishlisted ? 'IN WISHLIST' : 'SAVE IN WISHLIST'}</span>
                    </button>

                    <Link to={currentShowstopper?.id ? `/product/${currentShowstopper.id}` : '/shop'} className="btn btn-link text-decoration-none text-muted small ms-2">
                      View Details →
                    </Link>
                  </div>
                </div>

                <div className="col-lg-5">
                  <div className="showstopper-slider-wrap">
                    <div className="showstopper-img-frame position-relative">
                      <img
                        src={resolveProductImage(currentShowstopper?.image)}
                        alt={currentShowstopper?.name || 'Showstopper product'}
                        className="showstopper-img"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = coirMat1;
                        }}
                      />
                    </div>

                    <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
                      <button
                        type="button"
                        className="showstopper-nav-arrow"
                        onClick={() => setShowstopperIndex((prev) => (prev === 0 ? Math.max(0, showstopperList.length - 1) : prev - 1))}
                        aria-label="Previous showstopper"
                      >
                        <i className="bi bi-arrow-left"></i>
                      </button>
                      <span className="small text-muted">
                        {showstopperList.length > 0 ? (showstopperIndex % showstopperList.length) + 1 : 1} / {showstopperList.length || 1}
                      </span>
                      <button
                        type="button"
                        className="showstopper-nav-arrow"
                        onClick={() => setShowstopperIndex((prev) => (showstopperList.length > 0 ? (prev + 1) % showstopperList.length : 0))}
                        aria-label="Next showstopper"
                      >
                        <i className="bi bi-arrow-right"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading showstopper...</span>
                </div>
                <p className="text-muted small mt-2">Loading botanical highlight...</p>
              </div>
            ) : (
              <div className="text-center py-5">
                <span className="fs-1 mb-2 d-block">🌿</span>
                <h4 className="fw-bold text-dark mb-2">No Showstopper Products Available</h4>
                <p className="text-muted small mb-3">Freshly handcrafted botanical highlights will appear here once added to the catalog.</p>
                <Link to="/shop" className="btn btn-outline-success btn-sm rounded-pill px-4">
                  Browse Full Shop
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 8: MULTIPLE PRODUCT SLIDER D — TRENDING PRODUCTS
          ========================================================= */}
      <ProductSlider
        id="trending-products-slider"
        tag="Popular Right Now"
        title="Trending in Sustainable Homes"
        subtitle="High-demand eco essentials trending across conscious green households this season."
        products={trendingList}
        loading={loading}
        viewAllLink="/shop"
        viewAllText="View Trending Items"
        autoSlide={true}
        autoSlideInterval={4800}
      />

      {/* =========================================================
          SECTION 9: MULTIPLE PRODUCT SLIDER E — RECOMMENDED PRODUCTS
          ========================================================= */}
      <ProductSlider
        id="recommended-products-slider"
        tag="Handpicked Pairing"
        title="Recommended For Your Eco Journey"
        subtitle="Thoughtfully paired organic coir essentials to green every corner of your living space."
        products={recommendedList}
        loading={loading}
        viewAllLink="/shop"
        viewAllText="See Recommendations"
        autoSlide={true}
        autoSlideInterval={5400}
      />

      {/* =========================================================
          SECTION 10: SPLIT DARK GREEN ARTISAN STORY BANNER (Reference 4)
          ========================================================= */}
      <section className="artisan-story-section" id="artisan-story">
        <div className="container">
          <div className="artisan-banner-card reveal-on-scroll">
            <div className="row align-items-center g-5">
              <div className="col-lg-7">
                <span className="badge-artisan-tag">
                  🌿 Handcrafted Sustainability
                </span>

                <h2 className="artisan-banner-title font-display">
                  We Believe Change Begins at Home
                </h2>

                <p className="artisan-banner-desc">
                  By partnering with South Indian coconut farming cooperatives, we upcycle raw coconut husks
                  that were once discarded as agricultural byproduct. Every fiber is mechanically woven without synthetic binders
                  or petroleum chemicals, creating enduring lifestyle goods that safely return to nature.
                </p>

                <div className="artisan-bullets">
                  <div className="artisan-bullet-item">
                    <i className="bi bi-check-circle-fill text-emerald"></i>
                    <span>100% Pure Biodegradable Coconut Fiber</span>
                  </div>
                  <div className="artisan-bullet-item">
                    <i className="bi bi-check-circle-fill text-emerald"></i>
                    <span>Zero Plastics, Toxic Dyes, or Heavy Synthetics</span>
                  </div>
                  <div className="artisan-bullet-item">
                    <i className="bi bi-check-circle-fill text-emerald"></i>
                    <span>Directly Supports Rural Artisan Communities</span>
                  </div>
                </div>

                <div className="mt-4 pt-2">
                  <Link to="/shop" className="btn btn-light rounded-pill px-4 py-3 fw-bold text-dark shadow-sm">
                    <span>Explore Our Collection</span>
                    <i className="bi bi-arrow-right ms-2"></i>
                  </Link>
                </div>
              </div>

              <div className="col-lg-5">
                <div className="artisan-img-wrapper">
                  <img
                    src={coirPot1}
                    alt="Sustainable Coir Crafting"
                    className="artisan-img"
                  />
                  <div className="artisan-floating-badge">
                    <i className="bi bi-award-fill text-warning me-1"></i>
                    <span>Eco-Certified Craftsmanship</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 11: CUSTOMER EXPERIENCES (Reference 4 Testimonial)
          ========================================================= */}
      <section className="testimonials-section">
        <div className="container">
          <div className="section-header-modern reveal-on-scroll text-center">
            <span className="section-tag-modern">Real Experiences</span>
            <h2 className="section-title-modern font-display">Loved by Eco-Conscious Customers</h2>
            <p className="section-subtitle-modern mx-auto">
              Verified feedback from homeowners and organic gardeners who switched to GoGreen.
            </p>
          </div>

          <div className="row g-4">
            <div className="col-12 col-md-4 reveal-on-scroll">
              <div className="testimonial-card">
                <div className="testimonial-stars text-warning mb-2">
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill"></i>
                </div>
                <p className="testimonial-quote">
                  "The Natural Coir Door Mat is phenomenal. It effectively scrapes off mud and has zero synthetic chemical odor. A must-buy for any modern entryway."
                </p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">P</div>
                  <div>
                    <div className="testimonial-name">Praveen K.</div>
                    <div className="testimonial-role">Verified Buyer · Coir Mat</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4 reveal-on-scroll delay-100">
              <div className="testimonial-card">
                <div className="testimonial-stars text-warning mb-2">
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill"></i>
                </div>
                <p className="testimonial-quote">
                  "My balcony garden has completely flourished ever since I repotted in GoGreen coir pots. The soil breathes properly and root development is noticeable."
                </p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">A</div>
                  <div>
                    <div className="testimonial-name">Ananya S.</div>
                    <div className="testimonial-role">Terrace Gardener · Coir Pots</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4 reveal-on-scroll delay-200">
              <div className="testimonial-card">
                <div className="testimonial-stars text-warning mb-2">
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-fill me-1"></i>
                  <i className="bi bi-star-half"></i>
                </div>
                <p className="testimonial-quote">
                  "The heavy duty coir roll saved our garden slope from monsoon washout. Dense weave, completely natural, and delivered plastic-free right to our door."
                </p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">R</div>
                  <div>
                    <div className="testimonial-name">Rajesh M.</div>
                    <div className="testimonial-role">Landscape Designer · Coir Rolls</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 12: COMMUNITY NEWSLETTER (Reference 4 Newsletter Box)
          ========================================================= */}
      <section className="newsletter-section">
        <div className="container">
          <div className="newsletter-box reveal-on-scroll">
            <span className="badge-eco mb-3" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: 'none' }}>
              🌱 Join Our Green Movement
            </span>
            <h2 className="newsletter-title font-display">Subscribe for Sustainable Insights</h2>
            <p className="newsletter-desc">
              Receive seasonal organic gardening tips, natural home care guides, and exclusive eco product updates directly to your inbox.
            </p>

            {newsletterSubscribed ? (
              <div className="alert alert-light text-success fw-bold rounded-pill py-3">
                <i className="bi bi-check-circle-fill me-2"></i>
                Thank you! You have joined our sustainable living circle.
              </div>
            ) : (
              <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
                <input
                  type="email"
                  className="newsletter-input"
                  placeholder="Enter your email address..."
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  aria-label="Email address for newsletter"
                />
                <button type="submit" className="newsletter-btn">
                  Subscribe
                </button>
              </form>
            )}

            <div className="small opacity-75">
              <span>🌿 Zero spam. Unsubscribe at any time.</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
