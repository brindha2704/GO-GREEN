import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminProductModal from '../../components/admin/AdminProductModal';
import AdminCategoryModal from '../../components/admin/AdminCategoryModal';
import {
  fetchAdminStats,
  fetchCategories,
  createProductApi,
  createCategoryApi,
  ensureAdminToken,
} from '../../services/api';
import { resolveProductImage } from '../../utils/imageHelper';
import '../../styles/admin.css';

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  // Time filter state for chart (Reference 2)
  const [chartTimeframe, setChartTimeframe] = useState('monthly');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick action modals
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadDashboard = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      await ensureAdminToken();
      const [statsData, catsData] = await Promise.all([
        fetchAdminStats(),
        fetchCategories(),
      ]);
      setStats(statsData);
      setCategories(catsData || []);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
      setError(err.message || 'Error loading database analytics.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);
  }, [loadDashboard]);

  const showNotification = (msg, type = 'success') => {
    setStatusMsg({ text: msg, type });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleSaveProduct = async (productData) => {
    try {
      setIsSaving(true);
      await createProductApi(productData);
      showNotification(`Product "${productData.name}" created and synced to store!`, 'success');
      setShowProductModal(false);
      await loadDashboard(false);
    } catch (err) {
      console.error('Failed to create product:', err);
      showNotification(err.message || 'Failed to save product.', 'danger');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCategory = async (categoryData) => {
    try {
      setIsSaving(true);
      await createCategoryApi(categoryData);
      showNotification(`Category "${categoryData.name}" created and synced to store!`, 'success');
      setShowCategoryModal(false);
      await loadDashboard(false);
    } catch (err) {
      console.error('Failed to create category:', err);
      showNotification(err.message || 'Failed to save category.', 'danger');
    } finally {
      setIsSaving(false);
    }
  };

  const overview = stats?.overview || {
    totalProducts: 0,
    totalCategories: 0,
    availableProducts: 0,
    outOfStockProducts: 0,
    lowStockProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    confirmedOrders: 0,
    deliveredOrders: 0,
  };

  // Real database sales timeline & fulfillment calculation (Reference 2)
  const salesTimeline = stats?.salesTimeline || [];
  const hasSalesData = salesTimeline.length > 0 && overview.totalRevenue > 0;

  const totalOrdersCount = overview.totalOrders || 0;
  const deliveredCount = overview.deliveredOrders || 0;
  const confirmedCount = overview.confirmedOrders || 0;
  const pendingCount = Math.max(0, totalOrdersCount - deliveredCount - confirmedCount);
  const deliveredPercent = totalOrdersCount > 0 ? Math.round((deliveredCount / totalOrdersCount) * 100) : 0;
  const confirmedPercent = totalOrdersCount > 0 ? Math.round((confirmedCount / totalOrdersCount) * 100) : 0;

  const maxDayRevenue = hasSalesData ? Math.max(...salesTimeline.map((s) => s.revenue), 1) : 1;
  const peakItem = hasSalesData ? salesTimeline.reduce((max, cur) => (cur.revenue > max.revenue ? cur : max), salesTimeline[0]) : null;

  const padLeft = 70;
  const padRight = 660;
  const padBottom = 190;
  const padTop = 45;

  const chartPoints = hasSalesData
    ? salesTimeline.map((item, idx) => {
        const x = salesTimeline.length === 1
          ? (padLeft + padRight) / 2
          : padLeft + (idx / (salesTimeline.length - 1)) * (padRight - padLeft);
        const normalized = Math.min(1, Math.max(0, item.revenue / maxDayRevenue));
        const y = padBottom - normalized * (padBottom - padTop);
        return { x, y, revenue: item.revenue, label: item.label, date: item.date };
      })
    : [];

  let splinePath = '';
  let areaPath = '';
  if (chartPoints.length === 1) {
    splinePath = `M ${padLeft} ${chartPoints[0].y} L ${padRight} ${chartPoints[0].y}`;
    areaPath = `M ${padLeft} ${chartPoints[0].y} L ${padRight} ${chartPoints[0].y} L ${padRight} ${padBottom} L ${padLeft} ${padBottom} Z`;
  } else if (chartPoints.length > 1) {
    splinePath = `M ${chartPoints[0].x} ${chartPoints[0].y}`;
    for (let i = 0; i < chartPoints.length - 1; i++) {
      const p0 = chartPoints[i];
      const p1 = chartPoints[i + 1];
      const mx = (p0.x + p1.x) / 2;
      splinePath += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    areaPath = `${splinePath} L ${chartPoints[chartPoints.length - 1].x} ${padBottom} L ${chartPoints[0].x} ${padBottom} Z`;
  }

  // Filter recent products by search input
  const filteredRecentProducts = stats?.recentProducts?.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.categoryName && p.categoryName.toLowerCase().includes(searchQuery.toLowerCase()))
  ) || [];

  return (
    <div className="pixel-admin-layout">
      {/* =========================================================
          LEFT SIDEBAR (Reference 2: Pixel Commerce Mint Navigation)
          ========================================================= */}
      <AdminSidebar />

      {/* =========================================================
          MAIN CONTENT AREA (Reference 2: Overview & Analytic Cards)
          ========================================================= */}
      <main className="pixel-admin-main">
        {/* Top Header Bar */}
        <header className="pixel-topbar">
          <div>
            <h2 className="pixel-overview-title">Overview</h2>
            <p className="pixel-overview-sub">
              Welcome back, Store Administrator • Real-time PostgreSQL Telemetry
            </p>
          </div>

          <div className="pixel-topbar-actions">
            {/* Search Input Field */}
            <div className="pixel-search-wrap">
              <i className="bi bi-search pixel-search-icon"></i>
              <input
                type="text"
                className="pixel-search-input"
                placeholder="Search products, orders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search dashboard"
              />
            </div>

            {/* Live Status Pill */}
            <div className="pixel-date-pill">
              <i className="bi bi-calendar-check me-1 text-success"></i>
              <span>Live Database</span>
            </div>

            {/* Quick Action Buttons */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
              onClick={() => loadDashboard(false)}
              disabled={isRefreshing}
              title="Refresh database metrics"
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              {isRefreshing ? 'Syncing...' : 'Refresh'}
            </button>

            <button
              type="button"
              className="btn btn-outline-success btn-sm rounded-pill px-3 fw-semibold shadow-sm"
              onClick={() => setShowCategoryModal(true)}
            >
              <i className="bi bi-tag-fill me-1"></i> Add Category
            </button>

            <button
              type="button"
              className="btn btn-gogreen-primary btn-sm rounded-pill px-3 fw-semibold shadow-sm"
              onClick={() => setShowProductModal(true)}
            >
              <i className="bi bi-plus-lg me-1"></i> Add Product
            </button>
          </div>
        </header>

        {/* Notification Toast/Alert */}
        {statusMsg && (
          <div className={`alert alert-${statusMsg.type} alert-dismissible fade show shadow-sm mb-4`} role="alert">
            <i className={`bi ${statusMsg.type === 'success' ? 'bi-check-circle-fill' : 'bi-info-circle-fill'} me-2`}></i>
            <strong>{statusMsg.text}</strong>
            <button
              type="button"
              className="btn-close"
              onClick={() => setStatusMsg(null)}
              aria-label="Close"
            ></button>
          </div>
        )}

        {error && (
          <div className="alert alert-danger shadow-sm mb-4">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading telemetry...</span>
            </div>
            <div className="text-muted small mt-2">Aggregating PostgreSQL telemetry...</div>
          </div>
        ) : (
          <>
            {/* =========================================================
                ROW 1: 4 TOP KPI METRIC CARDS (Reference 2: Pixel Commerce)
                ========================================================= */}
            <div className="row g-4 mb-4">
              {/* Card 1: Total Sales / Revenue */}
              <div className="col-12 col-sm-6 col-xl-3">
                <div className="pixel-kpi-card">
                  <div className="pixel-kpi-head">
                    <span className="pixel-kpi-label">TOTAL SALES</span>
                    <div className="pixel-kpi-icon-box bg-teal-subtle text-teal">
                      <i className="bi bi-currency-rupee"></i>
                    </div>
                  </div>
                  <h3 className="pixel-kpi-value text-dark">
                    ₹{overview.totalRevenue.toLocaleString()}
                  </h3>
                  <div className="pixel-kpi-foot">
                    <span className="badge bg-success-subtle text-success border border-success-subtle fw-semibold">
                      <i className="bi bi-check-circle-fill me-1"></i> {overview.totalOrders} recorded orders
                    </span>
                    <span className="pixel-kpi-foot-text ms-auto">From PostgreSQL</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Total Orders */}
              <div className="col-12 col-sm-6 col-xl-3">
                <div className="pixel-kpi-card">
                  <div className="pixel-kpi-head">
                    <span className="pixel-kpi-label">TOTAL ORDERS</span>
                    <div className="pixel-kpi-icon-box bg-blue-subtle text-primary">
                      <i className="bi bi-bag-check-fill"></i>
                    </div>
                  </div>
                  <h3 className="pixel-kpi-value text-dark">
                    {overview.totalOrders}
                  </h3>
                  <div className="pixel-kpi-foot">
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold">
                      {deliveredCount} delivered
                    </span>
                    <span className="pixel-kpi-foot-text ms-auto">
                      {confirmedCount} confirmed, {pendingCount} pending
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Total Products / Inventory */}
              <div className="col-12 col-sm-6 col-xl-3">
                <div className="pixel-kpi-card">
                  <div className="pixel-kpi-head">
                    <span className="pixel-kpi-label">TOTAL PRODUCTS</span>
                    <div className="pixel-kpi-icon-box bg-orange-subtle text-warning">
                      <i className="bi bi-box-seam-fill"></i>
                    </div>
                  </div>
                  <h3 className="pixel-kpi-value text-dark">
                    {overview.totalProducts}
                  </h3>
                  <div className="pixel-kpi-foot">
                    <span className="badge bg-success-subtle text-success border border-success-subtle fw-semibold">
                      {overview.availableProducts} in stock
                    </span>
                    <span className="pixel-kpi-foot-text ms-auto">
                      {overview.lowStockProducts} low stock
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 4: Total Categories */}
              <div className="col-12 col-sm-6 col-xl-3">
                <div className="pixel-kpi-card">
                  <div className="pixel-kpi-head">
                    <span className="pixel-kpi-label">CATEGORIES</span>
                    <div className="pixel-kpi-icon-box bg-purple-subtle text-info">
                      <i className="bi bi-tags-fill"></i>
                    </div>
                  </div>
                  <h3 className="pixel-kpi-value text-dark">
                    {overview.totalCategories}
                  </h3>
                  <div className="pixel-kpi-foot">
                    <span className="pixel-kpi-foot-text">Active botanical collections</span>
                  </div>
                </div>
              </div>
            </div>

            {/* =========================================================
                ROW 2: TWO VISUAL CHARTS (Reference 2: SVG Wave & Donut Chart)
                ========================================================= */}
            <div className="row g-4 mb-4" id="sales-analytics">
              {/* Left Chart: Sales & Inventory Analytics (SVG Wave Area Chart) */}
              <div className="col-12 col-lg-8">
                <div className="pixel-chart-card h-100">
                  <div className="pixel-chart-header">
                    <div>
                      <h5 className="pixel-chart-title">Sales Analytics</h5>
                      <p className="pixel-chart-sub">Order revenue trajectory & daily fulfillment trends</p>
                    </div>

                    {/* Timeframe pill tabs (Reference 2) */}
                    <div className="pixel-chart-tabs">
                      <button
                        type="button"
                        className={`pixel-tab-btn ${chartTimeframe === 'monthly' ? 'active' : ''}`}
                        onClick={() => setChartTimeframe('monthly')}
                      >
                        Monthly
                      </button>
                      <button
                        type="button"
                        className={`pixel-tab-btn ${chartTimeframe === 'weekly' ? 'active' : ''}`}
                        onClick={() => setChartTimeframe('weekly')}
                      >
                        Weekly
                      </button>
                      <button
                        type="button"
                        className={`pixel-tab-btn ${chartTimeframe === 'today' ? 'active' : ''}`}
                        onClick={() => setChartTimeframe('today')}
                      >
                        Today
                      </button>
                    </div>
                  </div>

                  {/* SVG Wave Area Chart (Reference 2: Pixel Commerce smooth spline area chart) */}
                  <div className="pixel-wave-chart-container">
                    <svg viewBox="0 0 700 240" className="pixel-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="pixelEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
                          <stop offset="60%" stopColor="#10B981" stopOpacity="0.12" />
                          <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="pixelStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#174C3C" />
                          <stop offset="50%" stopColor="#10B981" />
                          <stop offset="100%" stopColor="#20C997" />
                        </linearGradient>
                      </defs>

                      {/* Dotted Grid lines */}
                      <line x1="20" y1="40" x2="680" y2="40" stroke="#E5EAE5" strokeDasharray="4 4" strokeWidth="1" />
                      <line x1="20" y1="90" x2="680" y2="90" stroke="#E5EAE5" strokeDasharray="4 4" strokeWidth="1" />
                      <line x1="20" y1="140" x2="680" y2="140" stroke="#E5EAE5" strokeDasharray="4 4" strokeWidth="1" />
                      <line x1="20" y1="190" x2="680" y2="190" stroke="#E5EAE5" strokeDasharray="4 4" strokeWidth="1" />

                      {/* Y-Axis Labels */}
                      <text x="25" y="38" fill="#88968C" fontSize="10" fontWeight="600">₹{Math.round(maxDayRevenue).toLocaleString()}</text>
                      <text x="25" y="88" fill="#88968C" fontSize="10" fontWeight="600">₹{Math.round(maxDayRevenue * 0.66).toLocaleString()}</text>
                      <text x="25" y="138" fill="#88968C" fontSize="10" fontWeight="600">₹{Math.round(maxDayRevenue * 0.33).toLocaleString()}</text>
                      <text x="25" y="188" fill="#88968C" fontSize="10" fontWeight="600">₹0</text>

                      {hasSalesData ? (
                        <>
                          {/* Shaded Area */}
                          <path
                            d={areaPath}
                            fill="url(#pixelEmeraldGrad)"
                          />

                          {/* Spline Wave Line */}
                          <path
                            d={splinePath}
                            fill="none"
                            stroke="url(#pixelStrokeGrad)"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />

                          {/* Data Point Dots */}
                          {chartPoints.map((pt, i) => (
                            <circle
                              key={i}
                              cx={pt.x}
                              cy={pt.y}
                              r={i === chartPoints.length - 1 ? 6 : 5}
                              fill={i === chartPoints.length - 1 ? '#10B981' : '#ffffff'}
                              stroke="#174C3C"
                              strokeWidth="2.5"
                            >
                              <title>{`${pt.label || pt.date}: ₹${pt.revenue.toLocaleString()}`}</title>
                            </circle>
                          ))}
                        </>
                      ) : (
                        <text x="350" y="120" textAnchor="middle" fill="#88968C" fontSize="14" fontWeight="500">
                          No order sales data recorded yet in PostgreSQL
                        </text>
                      )}
                    </svg>

                    {/* Floating Peak Indicator Pill (Reference 2) */}
                    {hasSalesData && peakItem && (
                      <div
                        className="pixel-chart-tooltip"
                        style={{
                          left: `${Math.min(85, Math.max(15, (peakItem.revenue / maxDayRevenue) * 70 + 10))}%`,
                          top: '16%'
                        }}
                      >
                        <span className="tooltip-badge">Peak ({peakItem.label || peakItem.date})</span>
                        <strong className="tooltip-val">₹{peakItem.revenue.toLocaleString()}</strong>
                      </div>
                    )}

                    {/* X-Axis Date Labels */}
                    <div className="pixel-chart-x-labels">
                      {hasSalesData ? (
                        chartPoints.map((pt, i) => (
                          <span key={i}>{pt.label || pt.date}</span>
                        ))
                      ) : (
                        <>
                          <span>Mon</span>
                          <span>Tue</span>
                          <span>Wed</span>
                          <span>Thu</span>
                          <span>Fri</span>
                          <span>Sat</span>
                          <span>Sun</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Chart: Fulfillment & Target (Concentric Donut Chart) */}
              <div className="col-12 col-lg-4">
                <div className="pixel-chart-card h-100 d-flex flex-column">
                  <div className="pixel-chart-header">
                    <div>
                      <h5 className="pixel-chart-title">Fulfillment Target</h5>
                      <p className="pixel-chart-sub">Order completion & delivery status</p>
                    </div>
                  </div>

                  {/* Concentric Donut SVG (Reference 2: Concentric ring chart) */}
                  <div className="pixel-donut-container flex-grow-1 d-flex flex-column align-items-center justify-content-center py-3">
                    <div className="position-relative d-inline-block">
                      <svg width="190" height="190" viewBox="0 0 190 190" className="pixel-donut-svg">
                        {/* Background track circle */}
                        <circle
                          cx="95"
                          cy="95"
                          r="70"
                          fill="none"
                          stroke="#EBF3ED"
                          strokeWidth="16"
                        />
                        {/* Delivered Progress Arc (Teal) */}
                        <circle
                          cx="95"
                          cy="95"
                          r="70"
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="16"
                          strokeDasharray="440"
                          strokeDashoffset={440 - (440 * deliveredPercent) / 100}
                          strokeLinecap="round"
                          transform="rotate(-90 95 95)"
                        />
                        {/* Confirmed Progress Arc (Blue) */}
                        <circle
                          cx="95"
                          cy="95"
                          r="52"
                          fill="none"
                          stroke="#3B82F6"
                          strokeWidth="10"
                          strokeDasharray="326"
                          strokeDashoffset={326 - (326 * confirmedPercent) / 100}
                          strokeLinecap="round"
                          transform="rotate(-90 95 95)"
                        />
                      </svg>

                      {/* Center Stats Text */}
                      <div className="pixel-donut-center-text">
                        <span className="donut-center-val">{deliveredPercent}%</span>
                        <span className="donut-center-lbl">Completed</span>
                      </div>
                    </div>

                    {/* Donut Legend */}
                    <div className="pixel-donut-legend mt-3 w-100 px-3">
                      <div className="d-flex justify-content-between align-items-center py-1 border-bottom">
                        <span className="d-flex align-items-center gap-2 small">
                          <span className="legend-dot bg-emerald"></span>
                          <span>Delivered</span>
                        </span>
                        <span className="fw-bold small">{deliveredCount} Orders ({deliveredPercent}%)</span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center py-1 border-bottom">
                        <span className="d-flex align-items-center gap-2 small">
                          <span className="legend-dot bg-primary"></span>
                          <span>Confirmed</span>
                        </span>
                        <span className="fw-bold small">{confirmedCount} Orders ({confirmedPercent}%)</span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center py-1">
                        <span className="d-flex align-items-center gap-2 small">
                          <span className="legend-dot bg-warning"></span>
                          <span>In Transit / Pending</span>
                        </span>
                        <span className="fw-bold small">{pendingCount} Orders</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* =========================================================
                ROW 3: RECENT PRODUCTS & CATEGORY DISTRIBUTION (Reference 2)
                ========================================================= */}
            <div className="row g-4">
              {/* Left Column: Top Inventory Products Grid */}
              <div className="col-12 col-lg-8">
                <div className="pixel-chart-card h-100">
                  <div className="pixel-chart-header">
                    <div>
                      <h5 className="pixel-chart-title">Store Products & Inventory</h5>
                      <p className="pixel-chart-sub">Real-time stock quantities and price status</p>
                    </div>
                    <Link to="/admin/products" className="btn btn-outline-success btn-sm rounded-pill px-3">
                      View All Products
                    </Link>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <thead className="table-light text-muted small text-uppercase">
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock Units</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRecentProducts.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="text-center py-4 text-muted">
                              No products found matching query.
                            </td>
                          </tr>
                        ) : (
                          filteredRecentProducts.map((p) => (
                            <tr key={p.id}>
                              <td>
                                <div className="d-flex align-items-center gap-3">
                                  <img
                                    src={resolveProductImage(p.image)}
                                    alt={p.name}
                                    className="rounded border"
                                    style={{ width: '44px', height: '44px', objectFit: 'cover' }}
                                  />
                                  <div>
                                    <div className="fw-semibold text-dark small">{p.name}</div>
                                    <div className="text-muted small">ID #{p.id}</div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="badge bg-light text-dark border">
                                  {p.categoryName || 'General'}
                                </span>
                              </td>
                              <td className="fw-bold text-success">
                                ₹{Number(p.price).toFixed(2)}
                              </td>
                              <td>
                                <span className="fw-semibold">{p.stockQuantity ?? 50}</span>
                              </td>
                              <td>
                                <span className={`badge ${p.inStock ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                                  {p.inStock ? 'In Stock' : 'Out of Stock'}
                                </span>
                              </td>
                              <td>
                                <Link
                                  to={`/admin/products`}
                                  className="btn btn-sm btn-light border rounded-pill px-3 text-secondary"
                                >
                                  Edit
                                </Link>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Right Column: Category Distribution */}
              <div className="col-12 col-lg-4">
                <div className="pixel-chart-card h-100">
                  <div className="pixel-chart-header">
                    <div>
                      <h5 className="pixel-chart-title">Category Distribution</h5>
                      <p className="pixel-chart-sub">Inventory share by product line</p>
                    </div>
                    <Link to="/admin/categories" className="btn btn-outline-success btn-sm rounded-pill px-3">
                      Manage
                    </Link>
                  </div>

                  <div className="p-2">
                    {stats?.categoryBreakdown?.map((cat) => {
                      const totalProds = overview.totalProducts || 1;
                      const percent = Math.round((cat.productCount / totalProds) * 100);
                      return (
                        <div key={cat.id} className="mb-4">
                          <div className="d-flex justify-content-between align-items-center mb-1 small">
                            <span className="fw-semibold text-dark">
                              {cat.name}
                            </span>
                            <span className="text-muted fw-bold">
                              {cat.productCount} items ({percent}%)
                            </span>
                          </div>
                          <div className="progress rounded-pill" style={{ height: '8px', backgroundColor: '#EEF5F0' }}>
                            <div
                              className="progress-bar bg-success rounded-pill"
                              role="progressbar"
                              style={{ width: `${percent}%` }}
                              aria-valuenow={percent}
                              aria-valuemin="0"
                              aria-valuemax="100"
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Quick Add Product Modal */}
      <AdminProductModal
        show={showProductModal}
        onClose={() => setShowProductModal(false)}
        onSave={handleSaveProduct}
        categories={categories}
        isSaving={isSaving}
      />

      {/* Quick Add Category Modal */}
      <AdminCategoryModal
        show={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onSave={handleSaveCategory}
        isSaving={isSaving}
      />
    </div>
  );
}

export default AdminDashboard;
