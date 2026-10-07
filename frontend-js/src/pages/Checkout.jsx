import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/users";

const Checkout = () => {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);

  const [cartItems, setCartItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  // =========================
  // GET ADDRESSES
  // =========================
  const fetchAddresses = async () => {
    try {
      const response = await fetch(`${API_URL}/addresses`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load addresses");
      }

      const savedAddresses = data.addresses || [];

      setAddresses(savedAddresses);

      // Select default address
      const defaultAddress = savedAddresses.find(
        (address) => address.is_default === true
      );

      if (defaultAddress) {
        setSelectedAddress(defaultAddress.id);
      } else if (savedAddresses.length > 0) {
        setSelectedAddress(savedAddresses[0].id);
      }
    } catch (error) {
      console.error("ADDRESS ERROR:", error);
      setError(error.message);
    }
  };

  // =========================
  // GET CART
  // =========================
  const fetchCart = () => {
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

  // =========================
  // LOAD DATA
  // =========================
  useEffect(() => {
    if (!token) {
      setError("Please login first.");
      setLoading(false);
      return;
    }

    const loadData = async () => {
      await fetchAddresses();
      fetchCart();
      setLoading(false);
    };

    loadData();
  }, []);

  // =========================
  // CALCULATE SUBTOTAL
  // =========================
  const subtotal = cartItems.reduce((total, item) => {
    return total + Number(item.price || 0) * Number(item.quantity || 1);
  }, 0);

  // =========================
  // SHIPPING
  // =========================
  const shipping = subtotal > 0 ? 50 : 0;

  // =========================
  // TOTAL
  // =========================
  const total = subtotal + shipping;

  // =========================
  // LOADING
  // =========================
  if (loading) {
    return <h2>Loading checkout...</h2>;
  }

  // =========================
  // PAGE
  // =========================
  return (
    <div
      style={{
        maxWidth: "1100px",
        margin: "40px auto",
        padding: "20px",
      }}
    >
      <h1>Checkout</h1>

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      {/* ================= ADDRESS ================= */}

      <h2>Select Delivery Address</h2>

      {addresses.length === 0 ? (
        <p>
          No saved address found. Please add an address first.
        </p>
      ) : (
        addresses.map((address) => (
          <div
            key={address.id}
            onClick={() => setSelectedAddress(address.id)}
            style={{
              border:
                selectedAddress === address.id
                  ? "2px solid green"
                  : "1px solid #ccc",

              borderRadius: "10px",

              padding: "20px",

              marginTop: "15px",

              cursor: "pointer",
            }}
          >
            <input
              type="radio"
              checked={selectedAddress === address.id}
              onChange={() =>
                setSelectedAddress(address.id)
              }
            />

            <strong style={{ marginLeft: "10px" }}>
              {address.city}
            </strong>

            {address.is_default && (
              <span style={{ marginLeft: "10px" }}>
                ⭐ Default
              </span>
            )}

            <p>{address.address_line}</p>

            <p>
              {address.city}, {address.state}
            </p>

            <p>
              PIN: {address.pincode}
            </p>
          </div>
        ))
      )}

      <hr
        style={{
          margin: "30px 0",
        }}
      />

      {/* ================= CART ================= */}

      <h2>Order Items</h2>

      {cartItems.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        cartItems.map((item, index) => (
          <div
            key={item.id || index}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              border: "1px solid #ddd",
              borderRadius: "10px",
              padding: "15px",
              marginTop: "10px",
            }}
          >
            <div>
              <strong>
                {item.name || item.title || "Product"}
              </strong>

              <p>
                ₹{item.price} × {item.quantity || 1}
              </p>
            </div>

            <strong>
              ₹
              {Number(item.price || 0) *
                Number(item.quantity || 1)}
            </strong>
          </div>
        ))
      )}

      <hr
        style={{
          margin: "30px 0",
        }}
      />

      {/* ================= SUMMARY ================= */}

      <h2>Order Summary</h2>

      <div
        style={{
          maxWidth: "400px",
          marginLeft: "auto",
          border: "1px solid #ddd",
          borderRadius: "10px",
          padding: "20px",
        }}
      >
        <p
          style={{
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>Subtotal</span>

          <strong>₹{subtotal}</strong>
        </p>

        <p
          style={{
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>Shipping</span>

          <strong>₹{shipping}</strong>
        </p>

        <hr />

        <h3
          style={{
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>Total</span>

          <span>₹{total}</span>
        </h3>

        <button
          disabled={
            !selectedAddress ||
            cartItems.length === 0
          }
          onClick={() => {
            console.log("Address:", selectedAddress);
            console.log("Cart:", cartItems);
            console.log("Total:", total);
          }}
          style={{
            width: "100%",
            padding: "14px",
            marginTop: "15px",
            cursor:
              selectedAddress &&
              cartItems.length > 0
                ? "pointer"
                : "not-allowed",
          }}
        >
          Place Order
        </button>
      </div>
    </div>
  );
};

export default Checkout;