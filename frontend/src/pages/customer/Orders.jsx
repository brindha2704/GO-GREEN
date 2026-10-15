import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchOrders } from '../../services/api';
import { resolveProductImage } from '../../utils/imageHelper';
import useScrollReveal from '../../hooks/useScrollReveal';
import '../../styles/orders.css';

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadOrders() {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchOrders();
        if (isMounted) {
          setOrders(data || []);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load orders:', err);
          setError(err.message || 'Unable to retrieve orders.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      isMounted = false;
    };
  }, []);

  // Scroll reveal
  useScrollReveal([orders, loading]);

  return (
    <div className="orders-view-page">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <div className="orders-breadcrumb">
          <Link to="/">Home</Link>
          <i className="bi bi-chevron-right"></i>
          <Link to="/shop/account">Account</Link>
          <i className="bi bi-chevron-right"></i>
          <span className="current">Order History</span>
        </div>

        {/* Heading */}
        <div className="orders-header-row">
          <h1 className="orders-main-title">My Orders</h1>
          <p className="orders-sub-desc">
            Track and review your confirmed sustainable coir purchases.
          </p>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="d-flex flex-column gap-3 my-3">
            {[1, 2].map((n) => (
              <div className="skeleton-card p-4" key={n}>
                <div className="d-flex justify-content-between mb-3">
                  <div className="skeleton-box skeleton-line w-25"></div>
                  <div className="skeleton-box skeleton-line w-25"></div>
                </div>
                <div className="skeleton-box skeleton-line w-75 mb-3"></div>
                <div className="d-flex gap-3 align-items-center">
                  <div className="skeleton-box" style={{ width: '60px', height: '60px' }}></div>
                  <div className="skeleton-box skeleton-line flex-grow-1"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="alert alert-warning rounded-4 p-4 my-4" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
          </div>
        ) : orders.length > 0 ? (
          /* Orders List */
          <div className="d-flex flex-column gap-3">
            {orders.map((order) => (
              <div className="order-record-card reveal-on-scroll" key={order.id}>
                {/* Order Header */}
                <div className="order-record-header">
                  <div className="order-meta-group">
                    <span className="order-meta-label">Order Number</span>
                    <span className="order-meta-val">{order.orderNumber}</span>
                  </div>

                  <div className="order-meta-group">
                    <span className="order-meta-label">Date Placed</span>
                    <span className="fw-semibold text-dark">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      }) : 'Today'}
                    </span>
                  </div>

                  <div className="order-meta-group">
                    <span className="order-meta-label">Total Amount</span>
                    <span className="order-meta-val text-success">
                      ₹{Number(order.totalAmount).toFixed(0)}
                    </span>
                  </div>

                  <div>
                    <span className="order-status-badge">
                      <i className="bi bi-check-circle-fill"></i>
                      {order.status || 'Confirmed'}
                    </span>
                  </div>
                </div>

                {/* Order Body */}
                <div className="order-record-body">
                  <div className="order-address-box">
                    <div className="row g-2">
                      <div className="col-12 col-md-6">
                        <strong>Recipient:</strong> {order.shippingName || 'Demo Customer'} ({order.shippingPhone || '+91 98765 43210'})
                      </div>
                      <div className="col-12 col-md-6">
                        <strong>Shipping Address:</strong> {order.shippingAddress || '123 Green Way, Eco City, India'}
                      </div>
                      <div className="col-12">
                        <strong>Payment:</strong> {order.paymentMethod || 'Cash on Delivery'}
                      </div>
                    </div>
                  </div>

                  <h6 className="fw-bold mb-3 text-dark">Items Ordered ({order.items?.length || 0}):</h6>
                  <div className="table-responsive">
                    <table className="order-table-items">
                      <tbody>
                        {(order.items || []).map((item, idx) => (
                          <tr key={idx}>
                            <td style={{ width: '70px' }}>
                              <img
                                src={resolveProductImage(item.image)}
                                alt={item.name}
                                className="order-item-thumb"
                              />
                            </td>
                            <td>
                              <Link
                                to={`/product/${item.productId}`}
                                className="order-item-name"
                              >
                                {item.name}
                              </Link>
                              <span className="small text-muted">
                                Size: {item.size || 'Standard'}
                              </span>
                            </td>
                            <td className="text-center">
                              <span className="small text-muted d-block">Qty</span>
                              <strong>{item.quantity}</strong>
                            </td>
                            <td className="text-end">
                              <span className="small text-muted d-block">Unit Price: ₹{Number(item.price).toFixed(0)}</span>
                              <strong className="text-success fs-6">₹{Number(item.subtotal).toFixed(0)}</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty Orders State */
          <div className="orders-empty-card">
            <div className="orders-empty-icon">
              <i className="bi bi-bag-check"></i>
            </div>
            <h2 className="orders-empty-title">No Orders Yet</h2>
            <p className="orders-empty-desc">
              You haven't placed any orders yet. When you complete checkout, your order receipts and delivery tracking details will appear here.
            </p>
            <button
              className="btn-gogreen-primary"
              onClick={() => navigate('/shop')}
            >
              <i className="bi bi-shop"></i> Start Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Orders;
