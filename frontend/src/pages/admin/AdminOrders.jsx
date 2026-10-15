import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/admin/AdminSidebar';
import {
  fetchAdminOrders,
  updateOrderStatusApi,
  ensureAdminToken,
} from '../../services/api';
import { resolveProductImage } from '../../utils/imageHelper';
import '../../styles/admin.css';

const STATUS_OPTIONS = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadOrders = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      await ensureAdminToken();
      const res = await fetchAdminOrders({ limit: 100 });
      setOrders(res.orders || []);
    } catch (err) {
      console.error('Failed to load admin orders:', err);
      setError(err.message || 'Error fetching customer orders.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders(true);
  }, [loadOrders]);

  const showNotification = (msg, type = 'success') => {
    setStatusMsg({ text: msg, type });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);
      await updateOrderStatusApi(orderId, newStatus);
      showNotification(`Order status updated to "${newStatus}".`, 'success');
      await loadOrders(false);
    } catch (err) {
      console.error('Status update failed:', err);
      showNotification(err.message || 'Failed to update order status.', 'danger');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const term = search.toLowerCase();
    const matchesSearch =
      search === '' ||
      o.orderNumber.toLowerCase().includes(term) ||
      (o.shippingName && o.shippingName.toLowerCase().includes(term)) ||
      (o.customerEmail && o.customerEmail.toLowerCase().includes(term)) ||
      (o.shippingAddress && o.shippingAddress.toLowerCase().includes(term));

    const matchesStatus = statusFilter === '' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="pixel-admin-layout">
      {/* =========================================================
          LEFT SIDEBAR (Reference 2: Pixel Commerce)
          ========================================================= */}
      <AdminSidebar />

      {/* =========================================================
          MAIN CANVAS
          ========================================================= */}
      <main className="pixel-admin-main">
        {/* Topbar Header */}
        <header className="pixel-topbar">
          <div>
            <h2 className="pixel-overview-title">Customer Orders</h2>
            <p className="pixel-overview-sub">
              Live order tracking, delivery status & invoice management • Real-time PostgreSQL
            </p>
          </div>

          <div className="pixel-topbar-actions">
            {/* Search Input Field */}
            <div className="pixel-search-wrap">
              <i className="bi bi-search pixel-search-icon"></i>
              <input
                type="text"
                className="pixel-search-input"
                placeholder="Search orders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search orders"
              />
            </div>

            {/* Status Filter */}
            <select
              className="form-select form-select-sm rounded-pill px-3 shadow-none border"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All Statuses ({orders.length})</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            {/* Actions */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
              onClick={() => loadOrders(false)}
              disabled={isRefreshing}
              title="Refresh orders"
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              {isRefreshing ? 'Syncing...' : 'Refresh'}
            </button>
          </div>
        </header>

        {/* Status Notification */}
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

        {/* Orders Card View */}
        <div className="pixel-chart-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h5 className="pixel-chart-title mb-0">Order Fulfillment Stream</h5>
              <span className="small text-muted">Showing {filteredOrders.length} of {orders.length} total orders</span>
            </div>
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 rounded-pill">
              <i className="bi bi-broadcast me-1"></i> Real-time PostgreSQL Orders
            </span>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">Loading orders...</span>
              </div>
              <div className="text-muted small mt-2">Loading customer orders from PostgreSQL...</div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-5 text-center text-muted">
              <i className="bi bi-inbox fs-1 d-block mb-2"></i>
              <h5>No orders found</h5>
              <p className="small mb-0">No customer orders matched your search or status filter.</p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {filteredOrders.map((order) => (
                <div key={order.id} className="card border rounded-3 p-3 shadow-sm bg-white">
                  <div className="d-flex flex-wrap justify-content-between align-items-center pb-2 mb-2 border-bottom gap-2">
                    <div className="d-flex align-items-center gap-3">
                      <span className="badge bg-light text-dark border fs-6 fw-bold">
                        {order.orderNumber}
                      </span>
                      <span className="text-muted small">
                        <i className="bi bi-calendar3 me-1"></i>
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <span className="small text-muted fw-semibold">Status:</span>
                      <select
                        className={`form-select form-select-sm fw-semibold rounded-pill px-3 ${
                          order.status === 'Delivered'
                            ? 'border-success text-success bg-success-subtle'
                            : order.status === 'Cancelled'
                            ? 'border-danger text-danger bg-danger-subtle'
                            : 'border-primary text-primary bg-primary-subtle'
                        }`}
                        style={{ width: '150px' }}
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        aria-label={`Update status for ${order.orderNumber}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row g-3 align-items-center">
                    <div className="col-12 col-md-4">
                      <div className="small fw-bold text-dark">{order.shippingName || 'Guest Customer'}</div>
                      <div className="small text-muted">{order.customerEmail}</div>
                      <div className="small text-muted">{order.shippingPhone || 'Phone not provided'}</div>
                    </div>

                    <div className="col-12 col-md-5">
                      <div className="small text-muted">Shipping Destination:</div>
                      <div className="small text-dark text-truncate" style={{ maxWidth: '380px' }}>
                        {order.shippingAddress || 'Standard Delivery Address'}
                      </div>
                      <div className="small text-muted mt-1">
                        Payment: <span className="fw-semibold text-dark">{order.paymentMethod || 'Cash on Delivery'}</span>
                      </div>
                    </div>

                    <div className="col-12 col-md-3 text-md-end">
                      <div className="small text-muted">Total Amount:</div>
                      <div className="fs-5 fw-bold text-success">
                        ₹{Number(order.totalAmount).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {order.items && order.items.length > 0 && (
                    <div className="mt-3 pt-2 border-top">
                      <div className="small fw-semibold text-muted mb-2">Order Line Items:</div>
                      <div className="d-flex flex-wrap gap-2">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="d-flex align-items-center gap-2 p-1 pe-3 bg-light rounded-pill border small"
                          >
                            <img
                              src={resolveProductImage(item.image)}
                              alt={item.name}
                              className="rounded-circle"
                              style={{ width: '28px', height: '28px', objectFit: 'cover' }}
                            />
                            <span className="fw-semibold">{item.name}</span>
                            {item.size && (
                              <span className="badge bg-white text-dark border ms-1 py-1 px-2" style={{ fontSize: '0.72rem' }}>
                                {item.size}
                              </span>
                            )}
                            <span className="text-muted">× {item.quantity}</span>
                            <span className="text-success fw-bold">₹{Number(item.price).toFixed(0)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminOrders;
