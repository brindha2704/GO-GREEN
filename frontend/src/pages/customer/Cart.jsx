import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { resolveProductImage } from '../../utils/imageHelper';
import '../../styles/cart.css';

function Cart() {
const {
items,
itemCount,
total,
loading,
actionLoading,
error,
refreshCart,
updateQuantity,
updateSize,
removeFromCart,
} = useCart();

const navigate = useNavigate();

useEffect(() => {
refreshCart();
}, [refreshCart]);

const availableSizes = ['Small', 'Medium', 'Large', 'Long'];

const handleCheckout = () => {
if (items.length === 0) return;
navigate('/checkout');
};

return (
<div className="cart-view-page">
<div className="container">
{/* Breadcrumb Navigation */}
<div className="cart-breadcrumb">
<Link to="/">Home</Link>
<i className="bi bi-chevron-right" />
<Link to="/shop">Shop</Link>
<i className="bi bi-chevron-right" />
<span className="current">Shopping Cart</span>
</div>

    {/* Header */}
    <div className="cart-header-row">
      <div>
        <h1 className="cart-main-title">Shopping Cart</h1>
        <span className="cart-count-badge">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
        </span>
      </div>

      <button
        type="button"
        className="btn btn-sm btn-outline-secondary rounded-pill px-3"
        onClick={refreshCart}
        disabled={actionLoading}
        title="Sync cart with database"
      >
        <i className="bi bi-arrow-clockwise me-1" />
        Sync Cart
      </button>
    </div>

    {/* Loading */}
    {loading ? (
      <div className="text-center py-5 my-5 bg-white rounded-4 shadow-sm">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading cart...</span>
        </div>
        <p className="text-muted mt-3">Connecting to database...</p>
      </div>
    ) : error ? (
      <div className="alert alert-warning text-center rounded-4 p-5 my-4">
        <i className="bi bi-exclamation-triangle-fill fs-2 text-warning d-block mb-3" />
        <h4>Unable to load cart</h4>
        <p className="text-muted mb-3">{error}</p>
        <button
          type="button"
          className="btn-gogreen-primary"
          onClick={refreshCart}
        >
          Try Again
        </button>
      </div>
    ) : items.length === 0 ? (
      /* Empty Cart */
      <div className="cart-empty-panel">
        <div className="cart-empty-icon">
          <i className="bi bi-bag-x" />
        </div>
        <h2 className="cart-empty-title">Your Cart is Empty</h2>
        <p className="cart-empty-desc">
          Looks like you haven't added any sustainable coir products to your
          cart yet. Explore our handcrafted collection to get started.
        </p>
        <Link to="/shop" className="btn-gogreen-primary">
          <i className="bi bi-shop" /> Explore Products
        </Link>
      </div>
    ) : (
      /* Cart Items and Summary */
      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-8">
          <div className="cart-items-card">
            <div className="table-responsive">
              <table className="cart-table-modern">
                <thead>
                  <tr>
                    <th style={{ minWidth: '220px' }}>Product</th>
                    <th>Size</th>
                    <th>Price</th>
                    <th style={{ minWidth: '130px' }}>Quantity</th>
                    <th>Subtotal</th>
                    <th />
                  </tr>
                </thead>

                <tbody>
                  {items.map((item) => {
                    const quantity = Number(item.quantity) || 0;
                    const price = Number(item.price) || 0;
                    const subtotal =
                      item.subtotal != null
                        ? Number(item.subtotal)
                        : price * quantity;

                    return (
                      <tr key={item.id} className="cart-table-row">
                        {/* Product */}
                        <td>
                          <div className="cart-item-preview">
                            <Link to={`/product/${item.productId}`}>
                              <img
                                src={resolveProductImage(item.image)}
                                alt={item.name}
                                className="cart-item-img-thumb"
                              />
                            </Link>

                            <div>
                              <Link
                                to={`/product/${item.productId}`}
                                className="cart-item-name"
                              >
                                {item.name}
                              </Link>
                              <span className="cart-item-id">
                                SKU: GG-{item.productId}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Size */}
                        <td>
                          <select
                            className="cart-size-dropdown"
                            value={item.size || 'Standard'}
                            onChange={(event) =>
                              updateSize(item.id, event.target.value)
                            }
                            disabled={actionLoading}
                            aria-label={`Select size for ${item.name}`}
                          >
                            {!availableSizes.includes(item.size) &&
                              item.size && (
                                <option value={item.size}>{item.size}</option>
                              )}

                            {availableSizes.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Unit Price */}
                        <td>
                          <span className="fw-semibold text-dark">
                            ₹{price.toFixed(2)}
                          </span>
                        </td>

                        {/* Quantity */}
                        <td>
                          <div className="cart-qty-stepper">
                            <button
                              type="button"
                              className="cart-qty-btn"
                              onClick={() =>
                                updateQuantity(item.id, quantity - 1)
                              }
                              disabled={actionLoading || quantity <= 1}
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>

                            <span className="cart-qty-val">{quantity}</span>

                            <button
                              type="button"
                              className="cart-qty-btn"
                              onClick={() =>
                                updateQuantity(item.id, quantity + 1)
                              }
                              disabled={actionLoading}
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Subtotal */}
                        <td>
                          <strong className="text-success fs-6">
                            ₹{subtotal.toFixed(2)}
                          </strong>
                        </td>

                        {/* Remove */}
                        <td>
                          <button
                            type="button"
                            className="cart-btn-remove"
                            onClick={() => removeFromCart(item.id)}
                            disabled={actionLoading}
                            title="Remove item"
                            aria-label={`Remove ${item.name} from cart`}
                          >
                            <i className="bi bi-trash3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-light border-top d-flex justify-content-between align-items-center">
              <Link
                to="/shop"
                className="btn btn-outline-secondary btn-sm rounded-pill px-3"
              >
                <i className="bi bi-arrow-left me-1" />
                Continue Shopping
              </Link>

              <span className="text-muted small">
                <i className="bi bi-shield-check text-success me-1" />
                100% Eco-Friendly Guarantee
              </span>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="col-12 col-lg-4">
          <div className="cart-summary-card">
            <h3 className="cart-summary-title">Order Summary</h3>

            <div className="cart-summary-line">
              <span>Selected Items</span>
              <span className="fw-semibold text-dark">{itemCount}</span>
            </div>

            <div className="cart-summary-line">
              <span>Items Subtotal</span>
              <span className="fw-semibold text-dark">
                ₹{Number(total).toFixed(2)}
              </span>
            </div>

            <div className="cart-summary-line">
              <span>Plastic-Free Delivery</span>
              <span className="text-success fw-bold">FREE</span>
            </div>

            <div className="cart-summary-line total-line">
              <span>Grand Total</span>
              <span className="cart-summary-total-price">
                ₹{Number(total).toFixed(2)}
              </span>
            </div>

            <button
              type="button"
              className="btn-gogreen-primary w-100 py-3 mt-4"
              onClick={handleCheckout}
              disabled={actionLoading || items.length === 0}
            >
              <i className="bi bi-shield-lock-fill me-1" />
              <span>Proceed to Checkout</span>
            </button>

            <div className="p-3 bg-light rounded-3 mt-3 text-muted small">
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="bi bi-lock-fill text-success" />
                <span>No registration required for ordering</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-arrow-repeat text-success" />
                <span>7-Day Sustainable Return Policy</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}
  </div>
</div>

);
}

export default Cart;