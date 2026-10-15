import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';
import '../../styles/product-slider.css';

/**
 * Premium Automatic Product Slider
 * - Horizontal sliding from right to left
 * - Pause on mouse hover, resume on leave
 * - Previous and next buttons
 * - Mobile touch swiping
 * - Keyboard navigation (Left/Right arrow keys)
 * - Dynamic products from backend API
 * - Respects prefers-reduced-motion
 * - Fully responsive with clean transitions
 */
function ProductSlider({
  title,
  subtitle,
  tag,
  products = [],
  loading = false,
  viewAllLink = '/shop',
  viewAllText = 'View All',
  autoSlide = true,
  autoSlideInterval = 4500,
  id = '',
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [visibleCount, setVisibleCount] = useState(4);

  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const touchStartTime = useRef(0);
  const sliderRef = useRef(null);

  // Responsive visible count calculation
  const updateVisibleCount = useCallback(() => {
    if (typeof window === 'undefined') return;
    const width = window.innerWidth;
    if (width >= 1200) {
      setVisibleCount(4);
    } else if (width >= 992) {
      setVisibleCount(3);
    } else if (width >= 576) {
      setVisibleCount(2);
    } else {
      setVisibleCount(1);
    }
  }, []);

  useEffect(() => {
    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, [updateVisibleCount]);

  // Tab visibility detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const totalProducts = products.length;
  const maxIndex = Math.max(0, totalProducts - visibleCount);

  // Keep currentIndex bounded if visibleCount changes
  useEffect(() => {
    if (currentIndex > maxIndex) {
      setCurrentIndex(maxIndex);
    }
  }, [currentIndex, maxIndex]);

  const handleNext = useCallback(() => {
    if (totalProducts <= visibleCount) return;
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [totalProducts, visibleCount, maxIndex]);

  const handlePrev = useCallback(() => {
    if (totalProducts <= visibleCount) return;
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [totalProducts, visibleCount, maxIndex]);

  // Auto-slide effect
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!autoSlide || isPaused || isTabHidden || prefersReducedMotion || totalProducts <= visibleCount) {
      return;
    }

    const timer = setInterval(() => {
      handleNext();
    }, autoSlideInterval);

    return () => clearInterval(timer);
  }, [autoSlide, isPaused, isTabHidden, totalProducts, visibleCount, handleNext, autoSlideInterval]);

  // Touch event handlers for mobile swiping
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
    touchStartTime.current = Date.now();
    setIsPaused(true);
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const deltaX = touchStartX.current - touchEndX.current;
    const deltaTime = Date.now() - touchStartTime.current;

    // Minimum swipe distance of 45px within 600ms
    if (Math.abs(deltaX) > 45 && deltaTime < 600) {
      if (deltaX > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    setIsPaused(false);
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  // Dot navigation points
  const dotCount = maxIndex + 1;
  const slideStepPercent = 100 / visibleCount;

  return (
    <section className="product-slider-section" id={id}>
      <div className="container">
        {/* Section Header */}
        <div className="product-slider-header d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4">
          <div className="product-slider-title-block">
            {tag && <span className="product-slider-tag">{tag}</span>}
            <h2 className="product-slider-title mb-1 font-display">{title}</h2>
            {subtitle && <p className="product-slider-subtitle mb-0">{subtitle}</p>}
          </div>

          <div className="product-slider-controls d-flex align-items-center gap-3 mt-3 mt-md-0">
            {viewAllLink && (
              <Link to={viewAllLink} className="product-slider-view-all">
                <span>{viewAllText}</span>
                <i className="bi bi-arrow-right"></i>
              </Link>
            )}

            {totalProducts > visibleCount && (
              <div className="slider-arrow-group d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="slider-nav-btn slider-nav-prev"
                  onClick={handlePrev}
                  aria-label={`Previous ${title} items`}
                  title="Previous slide"
                >
                  <i className="bi bi-chevron-left"></i>
                </button>
                <button
                  type="button"
                  className="slider-nav-btn slider-nav-next active"
                  onClick={handleNext}
                  aria-label={`Next ${title} items`}
                  title="Next slide"
                >
                  <i className="bi bi-chevron-right"></i>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Carousel Container */}
        <div
          ref={sliderRef}
          className="product-slider-viewport"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={title}
        >
          {loading ? (
            <div className="row g-4 flex-nowrap overflow-hidden">
              {[1, 2, 3, 4].slice(0, visibleCount).map((n) => (
                <div
                  key={n}
                  style={{ flex: `0 0 ${100 / visibleCount}%`, maxWidth: `${100 / visibleCount}%` }}
                  className="px-2"
                >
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
          ) : totalProducts === 0 ? (
            <div className="product-slider-empty text-center py-5">
              <span className="fs-1 mb-2 d-block">🌿</span>
              <h5 className="fw-bold text-dark mb-1">No products currently available</h5>
              <p className="text-muted small mb-0">Check back soon as our artisans craft fresh botanical batches.</p>
            </div>
          ) : (
            <div
              className="product-slider-track"
              style={{
                transform: `translateX(-${currentIndex * slideStepPercent}%)`,
              }}
            >
              {products.map((product, idx) => (
                <div
                  key={product.id || idx}
                  className="product-slider-item"
                  style={{
                    flex: `0 0 ${slideStepPercent}%`,
                    maxWidth: `${slideStepPercent}%`,
                  }}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${idx + 1} of ${totalProducts}`}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Indicators and Status */}
        {totalProducts > visibleCount && (
          <div className="product-slider-footer d-flex justify-content-between align-items-center mt-3 pt-2">
            <div className="slider-dots-container d-flex align-items-center gap-1" role="tablist" aria-label={`${title} slides`}>
              {Array.from({ length: Math.min(dotCount, 8) }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`slider-dot-btn ${idx === currentIndex ? 'active' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-selected={idx === currentIndex}
                  role="tab"
                />
              ))}
            </div>

            <div className="d-flex align-items-center gap-2">
              {isPaused && (
                <span className="slider-pause-badge">
                  <i className="bi bi-pause-fill me-1"></i>Paused
                </span>
              )}
              <span className="slider-counter-text small text-muted">
                {currentIndex + 1}–{Math.min(currentIndex + visibleCount, totalProducts)} of {totalProducts}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default ProductSlider;
