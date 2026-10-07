import React, { useEffect, useState } from "react";
import "./Cart.css";

const Cart = () => {
  const [cartItems, setCartItems] = useState([]);

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = () => {
    try {
      const savedCart = JSON.parse(
        localStorage.getItem("cart") || "[]"
      );

      setCartItems(savedCart);
    } catch (error) {
      console.error("CART ERROR:", error);
      setCartItems([]);
    }
  };

  const saveCart = (cart) => {
    localStorage.setItem("cart", JSON.stringify(cart));
    setCartItems(cart);
  };

  const increaseQuantity = (id) => {
    const updatedCart = cartItems.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          quantity: Number(item.quantity || 1) + 1,
        };
      }

      return item;
    });

    saveCart(updatedCart);
  };

  const decreaseQuantity = (id) => {
    const updatedCart = cartItems
      .map((item) => {
        if (item.id === id) {
          return {
            ...item,
            quantity: Number(item.quantity || 1) - 1,
          };
        }

        return item;
      })
      .filter((item) => Number(item.quantity || 0) > 0);

    saveCart(updatedCart);
  };

  const removeItem = (id) => {
    const updatedCart = cartItems.filter(
      (item) => item.id !== id
    );

    saveCart(updatedCart);
  };

  const clearCart = () => {
    localStorage.removeItem("cart");
    setCartItems([]);
  };

  const subtotal = cartItems.reduce((total, item) => {
    return (
      total +
      Number(item.price || 0) *
        Number(item.quantity || 1)
    );
  }, 0);

  const shipping = subtotal > 0 ? 50 : 0;

  const total = subtotal + shipping;

  return (
    <div className="cart-page">

      <div className="cart-container">

        {/* HEADER */}

        <div className="cart-header">
          <div>
            <h1>Shopping Cart</h1>
            <p>
              {cartItems.length} item
              {cartItems.length !== 1 ? "s" : ""}
            </p>
          </div>

          {cartItems.length > 0 && (
            <button
              className="clear-cart-btn"
              onClick={clearCart}
            >
              Clear Cart
            </button>
          )}
        </div>

        {/* EMPTY CART */}

        {cartItems.length === 0 ? (
          <div className="empty-cart">

            <div className="empty-cart-icon">
              🛒
            </div>

            <h2>Your cart is empty</h2>

            <p>
              Add some products to your cart
              to continue shopping.
            </p>

            <a
              href="/shop"
              className="shop-btn"
            >
              Continue Shopping
            </a>

          </div>
        ) : (

          <div className="cart-layout">

            {/* CART ITEMS */}

            <div className="cart-items">

              {cartItems.map((item) => (

                <div
                  className="cart-item"
                  key={item.id}
                >

                  {/* IMAGE */}

                  <div className="cart-image">

                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name || "Product"}
                      />
                    ) : (
                      <div className="no-image">
                        🌱
                      </div>
                    )}

                  </div>

                  {/* DETAILS */}

                  <div className="cart-details">

                    <h3>
                      {item.name ||
                        item.title ||
                        "Product"}
                    </h3>

                    {item.size && (
                      <p>
                        Size: {item.size}
                      </p>
                    )}

                    <div className="cart-price">
                      ₹{Number(item.price || 0)}
                    </div>

                    {/* QUANTITY */}

                    <div className="quantity-control">

                      <button
                        onClick={() =>
                          decreaseQuantity(item.id)
                        }
                      >
                        −
                      </button>

                      <span>
                        {item.quantity || 1}
                      </span>

                      <button
                        onClick={() =>
                          increaseQuantity(item.id)
                        }
                      >
                        +
                      </button>

                    </div>

                  </div>

                  {/* ITEM TOTAL */}

                  <div className="cart-item-right">

                    <strong>
                      ₹
                      {Number(item.price || 0) *
                        Number(item.quantity || 1)}
                    </strong>

                    <button
                      className="remove-btn"
                      onClick={() =>
                        removeItem(item.id)
                      }
                    >
                      Remove
                    </button>

                  </div>

                </div>

              ))}

            </div>

            {/* SUMMARY */}

            <div className="cart-summary">

              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <strong>₹{subtotal}</strong>
              </div>

              <div className="summary-row">
                <span>Shipping</span>
                <strong>₹{shipping}</strong>
              </div>

              <div className="summary-line" />

              <div className="summary-total">
                <span>Total</span>
                <strong>₹{total}</strong>
              </div>

              <button
                className="checkout-btn"
                onClick={() => {
                  window.location.href =
                    "/checkout";
                }}
              >
                Proceed to Checkout
              </button>

              <a
                href="/shop"
                className="continue-shopping"
              >
                ← Continue Shopping
              </a>

            </div>

          </div>

        )}

      </div>

    </div>
  );
};

export default Cart;