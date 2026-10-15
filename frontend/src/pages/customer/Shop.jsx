import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ProductCard from '../../components/customer/ProductCard';
import { fetchCategories, fetchProducts } from '../../services/api';
import usePolling from '../../hooks/usePolling';
import useScrollReveal from '../../hooks/useScrollReveal';
import '../../styles/shop.css';

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL Query Parameters
  const initialCategory = searchParams.get('category') || '';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || '';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);

  // Local Filter States
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [sortOption, setSortOption] = useState(initialSort);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [currentPage, setCurrentPage] = useState(initialPage || 1);

  // Data States
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    totalCount: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load Categories dynamically from PostgreSQL
  const loadCats = useCallback(async () => {
    try {
      const cats = await fetchCategories();
      setCategories(cats || []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  }, []);

  useEffect(() => {
    loadCats();
  }, [loadCats]);

  // Sync state if URL searchParams change
  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || '');
    const s = searchParams.get('search') || '';
    setSearchTerm(s);
    setSearchInput(s);
    setSortOption(searchParams.get('sort') || '');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
    setCurrentPage(parseInt(searchParams.get('page') || '1', 10));
  }, [searchParams]);

  // Fetch Products based on backend parameters
  const loadProducts = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit: 8,
      };

      if (selectedCategory) params.category = selectedCategory;
      if (searchTerm) params.search = searchTerm;
      if (sortOption) params.sort = sortOption;
      if (minPrice !== '') params.minPrice = minPrice;
      if (maxPrice !== '') params.maxPrice = maxPrice;

      const data = await fetchProducts(params);

      setProducts(data.products || []);
      setPagination(data.pagination || { page: 1, limit: 8, totalCount: 0, totalPages: 1 });
    } catch (err) {
      console.error('Failed to load products from API:', err);
      if (!isBackground) {
        setError(err.message || 'Error fetching products from server.');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  }, [selectedCategory, searchTerm, sortOption, minPrice, maxPrice, currentPage]);

  useEffect(() => {
    loadProducts(false);

    const handleProductsChange = () => {
      loadProducts(true);
    };

    const handleCategoriesChange = () => {
      loadCats();
      loadProducts(true);
    };

    window.addEventListener('gogreen:products-changed', handleProductsChange);
    window.addEventListener('gogreen:categories-changed', handleCategoriesChange);

    return () => {
      window.removeEventListener('gogreen:products-changed', handleProductsChange);
      window.removeEventListener('gogreen:categories-changed', handleCategoriesChange);
    };
  }, [loadProducts, loadCats]);

  // Periodic polling & event sync for live admin updates
  usePolling(() => {
    loadProducts(true);
    loadCats();
  }, 6000);

  // Scroll reveal
  useScrollReveal();

  // Helper to update URL search parameters
  const updateUrlParams = (newParams) => {
    const current = Object.fromEntries(searchParams.entries());
    const merged = { ...current, ...newParams };

    Object.keys(merged).forEach((key) => {
      if (merged[key] === '' || merged[key] === null || merged[key] === undefined) {
        delete merged[key];
      }
    });

    setSearchParams(merged);
  };

  const handleCategoryChange = (catSlug) => {
    setSelectedCategory(catSlug);
    setCurrentPage(1);
    updateUrlParams({ category: catSlug, page: 1 });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchTerm(searchInput.trim());
    setCurrentPage(1);
    updateUrlParams({ search: searchInput.trim(), page: 1 });
  };

  const handleSortChange = (e) => {
    const newSort = e.target.value;
    setSortOption(newSort);
    setCurrentPage(1);
    updateUrlParams({ sort: newSort, page: 1 });
  };

  const handlePricePreset = (min, max) => {
    setMinPrice(min);
    setMaxPrice(max);
    setCurrentPage(1);
    updateUrlParams({ minPrice: min, maxPrice: max, page: 1 });
  };

  const handleResetFilters = () => {
    setSelectedCategory('');
    setSearchTerm('');
    setSearchInput('');
    setSortOption('');
    setMinPrice('');
    setMaxPrice('');
    setCurrentPage(1);
    setSearchParams({});
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setCurrentPage(newPage);
      updateUrlParams({ page: newPage });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const hasActiveFilters = Boolean(
    selectedCategory || searchTerm || sortOption || minPrice || maxPrice
  );

  return (
    <div className="shop-catalog-page">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <div className="shop-breadcrumb">
          <Link to="/">Home</Link>
          <i className="bi bi-chevron-right"></i>
          <span className="current">Shop Catalog</span>
          {selectedCategory && (
            <>
              <i className="bi bi-chevron-right"></i>
              <span className="current text-capitalize">{selectedCategory.replace(/-/g, ' ')}</span>
            </>
          )}
        </div>

        {/* Shop Header Banner */}
        <div className="shop-banner">
          <span className="shop-banner-tag">Sustainable Living Catalog</span>
          <h1 className="shop-banner-title">Natural Coconut Coir Collection</h1>
          <p className="shop-banner-desc">
            Explore 100% biodegradable door mats, breathable planter pots, continuous landscape rolls, and trough liners.
          </p>
        </div>

        {/* Filter Controls Panel */}
        <div className="shop-filter-panel">
          <div className="row g-3 align-items-center">
            {/* Search Input */}
            <div className="col-12 col-md-6 col-lg-5">
              <form onSubmit={handleSearchSubmit}>
                <div className="shop-search-input-group">
                  <i className="bi bi-search shop-search-icon"></i>
                  <input
                    type="search"
                    className="shop-search-field"
                    placeholder="Search by product name or description..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    aria-label="Search products"
                  />
                </div>
              </form>
            </div>

            {/* Sort Dropdown */}
            <div className="col-8 col-md-4 col-lg-4">
              <div className="d-flex align-items-center gap-2">
                <span className="small text-muted fw-semibold text-nowrap d-none d-sm-inline">Sort by:</span>
                <select
                  className="form-select shop-sort-select"
                  value={sortOption}
                  onChange={handleSortChange}
                  aria-label="Sort products"
                >
                  <option value="">Featured Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                  <option value="name_desc">Name: Z to A</option>
                  <option value="rating_desc">Highest Customer Rating</option>
                  <option value="newest">Recently Added</option>
                </select>
              </div>
            </div>

            {/* Reset Filters */}
            <div className="col-4 col-md-2 col-lg-3 text-end">
              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger rounded-pill px-3"
                  onClick={handleResetFilters}
                  aria-label="Clear active filters"
                >
                  <i className="bi bi-x-circle me-1"></i>
                  <span className="d-none d-sm-inline">Clear Filters</span>
                  <span className="d-inline d-sm-none">Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="shop-chips-wrap">
            <span className="small text-muted fw-bold me-2">Category:</span>
            <button
              type="button"
              className={`shop-filter-chip ${selectedCategory === '' ? 'active' : ''}`}
              onClick={() => handleCategoryChange('')}
            >
              All Products
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                className={`shop-filter-chip ${selectedCategory === cat.slug ? 'active' : ''}`}
                onClick={() => handleCategoryChange(cat.slug)}
              >
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {/* Price Range Filter Presets */}
          <div className="shop-price-presets">
            <span className="small text-muted fw-bold me-2">Price:</span>
            <button
              type="button"
              className={`shop-price-chip ${minPrice === '' && maxPrice === '' ? 'active' : ''}`}
              onClick={() => handlePricePreset('', '')}
            >
              All Prices
            </button>
            <button
              type="button"
              className={`shop-price-chip ${minPrice === '' && maxPrice === '350' ? 'active' : ''}`}
              onClick={() => handlePricePreset('', '350')}
            >
              Under ₹350
            </button>
            <button
              type="button"
              className={`shop-price-chip ${minPrice === '350' && maxPrice === '600' ? 'active' : ''}`}
              onClick={() => handlePricePreset('350', '600')}
            >
              ₹350 - ₹600
            </button>
            <button
              type="button"
              className={`shop-price-chip ${minPrice === '600' && maxPrice === '' ? 'active' : ''}`}
              onClick={() => handlePricePreset('600', '')}
            >
              Above ₹600
            </button>
          </div>
        </div>

        {/* Results Meta */}
        <div className="shop-results-meta">
          <div className="shop-results-count">
            Showing <strong>{products.length}</strong> of <strong>{pagination.totalCount}</strong> eco products
            {selectedCategory && (
              <span> in <strong>{selectedCategory.replace(/-/g, ' ')}</strong></span>
            )}
            {searchTerm && (
              <span> matching <em>"{searchTerm}"</em></span>
            )}
          </div>
          {pagination.totalPages > 1 && (
            <div className="small text-muted">
              Page {pagination.page} of {pagination.totalPages}
            </div>
          )}
        </div>

        {/* Product Grid / States */}
        {loading ? (
          <div className="row g-4 my-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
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
        ) : error ? (
          <div className="alert alert-warning text-center rounded-4 p-5 my-4" role="alert">
            <i className="bi bi-exclamation-triangle-fill fs-2 text-warning d-block mb-3"></i>
            <h4>Could not load products</h4>
            <p className="text-muted mb-4">{error}</p>
            <button className="btn-gogreen-primary" onClick={() => loadProducts(false)}>
              <i className="bi bi-arrow-clockwise"></i> Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="shop-empty-state">
            <div className="shop-empty-icon">
              <i className="bi bi-search"></i>
            </div>
            <h3 className="shop-empty-title">No matching products found</h3>
            <p className="shop-empty-desc">
              We couldn't find any eco products matching your current search or price filters. Try adjusting your filter parameters.
            </p>
            <button className="btn-gogreen-primary" onClick={handleResetFilters}>
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="row g-4">
              {products.map((product) => (
                <div className="col-12 col-sm-6 col-lg-3" key={product.id}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="shop-pagination" role="navigation" aria-label="Pagination">
                <button
                  type="button"
                  className="shop-page-btn shop-page-btn-text"
                  disabled={currentPage <= 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  aria-label="Previous Page"
                >
                  <i className="bi bi-chevron-left me-1"></i> Prev
                </button>

                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`shop-page-btn ${p === currentPage ? 'active' : ''}`}
                    onClick={() => handlePageChange(p)}
                    aria-label={`Page ${p}`}
                    aria-current={p === currentPage ? 'page' : undefined}
                  >
                    {p}
                  </button>
                ))}

                <button
                  type="button"
                  className="shop-page-btn shop-page-btn-text"
                  disabled={currentPage >= pagination.totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  aria-label="Next Page"
                >
                  Next <i className="bi bi-chevron-right ms-1"></i>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Shop;
