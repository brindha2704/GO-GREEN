import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { resolveProductImage } from '../../utils/imageHelper';
import coirMat1 from '../../assets/images/coir-mat-1.jpg';
import coirPot1 from '../../assets/images/coir-pot-1.jpg';
import coirRoll1 from '../../assets/images/coir-roll-1.jpg';
import coirLinear1 from '../../assets/images/coir-linear-1.jpg';
import '../../styles/category-slider.css';

const DEFAULT_CATEGORY_IMAGES = {
  'coir-mat': coirMat1,
  'coir-mats': coirMat1,
  'coir-pots': coirPot1,
  'coir-roll': coirRoll1,
  'coir-rolls': coirRoll1,
  'coir-linear': coirLinear1,
  'coir-linear-products': coirLinear1,
};

/**
 * Premium Category Slider
 * - Dynamically loaded from PostgreSQL
 * - Horizontal sliding with smooth animations
 * - Prev/Next navigation controls
 * - Mobile touch swiping
 * - Hover pause
 * - Real-time admin synchronization
 */
function CategorySlider({
  categories = [],
  loading = false,
  autoSlide = true,
  autoSlideInterval = 5000,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(4);

  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const touchStartTime = useRef(0);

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

  const totalCategories = categories.length;
  const maxIndex = Math.max(0, totalCategories - visibleCount);

  useEffect(() => {
    if (currentIndex > maxIndex) {
      setCurrentIndex(maxIndex);
    }
  }, [currentIndex, maxIndex]);

  const handleNext = useCallback(() => {
    if (totalCategories <= visibleCount) return;
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [totalCategories, visibleCount, maxIndex]);

  const handlePrev = useCallback(() => {
    if (totalCategories <= visibleCount) return;
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [totalCategories, visibleCount, maxIndex]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!autoSlide || isPaused || prefersReducedMotion || totalCategories <= visibleCount) {
      return;
    }

    const timer = setInterval(() => {
      handleNext();
    }, autoSlideInterval);

    return () => clearInterval(timer);
  }, [autoSlide, isPaused, totalCategories, visibleCount, handleNext, autoSlideInterval]);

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
    if (Math.abs(deltaX) > 40 && deltaTime < 600) {
      if (deltaX > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    setIsPaused(false);
  };

  const slideStepPercent = 100 / visibleCount;

  return (
    <section className="category-slider-section" id="categories-section">
      <div className="container">
        {/* Header */}
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4">
          <div>
            <span className="category-slider-tag">Curated Collections</span>
            <h2 className="category-slider-title mb-1 font-display">Shop by Category</h2>
            <p className="category-slider-subtitle mb-0">
              Explore our core categories engineered from organic coconut fiber for homes, gardens, and commercial spaces.
            </p>
          </div>

          <div className="d-flex align-items-center gap-3 mt-3 mt-md-0">
            <Link to="/shop" className="category-slider-all-link">
              <span>View Full Catalog</span>
              <i className="bi bi-arrow-right"></i>
            </Link>

            {totalCategories > visibleCount && (
              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="cat-slider-nav-btn cat-nav-prev"
                  onClick={handlePrev}
                  aria-label="Previous categories"
                >
                  <i className="bi bi-chevron-left"></i>
                </button>
                <button
                  type="button"
                  className="cat-slider-nav-btn cat-nav-next active"
                  onClick={handleNext}
                  aria-label="Next categories"
                >
                  <i className="bi bi-chevron-right"></i>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Viewport */}
        <div
          className="category-slider-viewport"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {loading ? (
            <div className="row g-4 flex-nowrap overflow-hidden">
              {[1, 2, 3, 4].slice(0, visibleCount).map((n) => (
                <div
                  key={n}
                  style={{ flex: `0 0 ${100 / visibleCount}%`, maxWidth: `${100 / visibleCount}%` }}
                  className="px-2"
                >
                  <div className="skeleton-card" style={{ height: '340px' }}>
                    <div className="skeleton-box skeleton-img" style={{ height: '180px' }}></div>
                    <div className="skeleton-box skeleton-line w-50 mt-3 mx-auto"></div>
                    <div className="skeleton-box skeleton-line w-75 mt-2 mx-auto"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="category-slider-track"
              style={{
                transform: `translateX(-${currentIndex * slideStepPercent}%)`,
              }}
            >
              {categories.map((cat, idx) => {
                const fallbackImg = DEFAULT_CATEGORY_IMAGES[cat.slug] || coirMat1;
                const catImg = cat.image ? resolveProductImage(cat.image) : fallbackImg;
                return (
                  <div
                    key={cat.id || cat.slug || idx}
                    className="category-slider-item"
                    style={{
                      flex: `0 0 ${slideStepPercent}%`,
                      maxWidth: `${slideStepPercent}%`,
                    }}
                  >
                    <Link
                      to={`/shop?category=${cat.slug}`}
                      className="category-slider-card h-100"
                    >
                      <div className="category-slider-img-wrap">
                        <img
                          src={catImg}
                          alt={cat.name}
                          className="category-slider-img"
                          loading="lazy"
                          onError={(e) => {
                            if (e.target.src !== fallbackImg) {
                              e.target.src = fallbackImg;
                            }
                          }}
                        />
                        <div className="category-slider-overlay"></div>
                      </div>
                      <div className="category-slider-body">
                        <h4 className="category-slider-card-title">{cat.name}</h4>
                        <p className="category-slider-card-desc">
                          {cat.description || 'Natural, durable, 100% biodegradable coir essentials.'}
                        </p>
                        <span className="category-slider-link-btn">
                          Explore Collection <i className="bi bi-arrow-right"></i>
                        </span>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dots */}
        {totalCategories > visibleCount && (
          <div className="d-flex justify-content-center align-items-center gap-1 mt-4">
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`cat-dot-btn ${idx === currentIndex ? 'active' : ''}`}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Jump to category slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default CategorySlider;
