import React, { useEffect, useState } from "react";
import "./Address.css";

const API_URL = "http://localhost:5000/api/addresses";

function Address() {
  const [addresses, setAddresses] = useState([]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address_line: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
  });

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  // ===============================
  // GET ADDRESSES
  // ===============================

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      setError("");

      if (!token) {
        setError("Please login first.");
        return;
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load addresses"
        );
      }

      setAddresses(data.addresses || []);
    } catch (err) {
      console.error("FETCH ADDRESS ERROR:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  // ===============================
  // INPUT CHANGE
  // ===============================

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // ===============================
  // RESET FORM
  // ===============================

  const resetForm = () => {
    setForm({
      name: "",
      phone: "",
      address_line: "",
      city: "",
      district: "",
      state: "",
      pincode: "",
    });

    setEditingId(null);
    setMessage("");
    setError("");
  };

  // ===============================
  // ADD / UPDATE ADDRESS
  // ===============================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!token) {
      setError("Please login first.");
      return;
    }

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to save address"
        );
      }

      setMessage(
        editingId
          ? "Address updated successfully"
          : "Address added successfully"
      );

      resetForm();

      await fetchAddresses();
    } catch (err) {
      console.error("SAVE ADDRESS ERROR:", err);
      setError(err.message);
    }
  };

  // ===============================
  // EDIT ADDRESS
  // ===============================

  const handleEdit = (address) => {
    setEditingId(address.id);

    setForm({
      name: address.name || "",
      phone: address.phone || "",
      address_line: address.address_line || "",
      city: address.city || "",
      district: address.district || "",
      state: address.state || "",
      pincode: address.pincode || "",
    });

    setMessage("");
    setError("");
  };

  // ===============================
  // DELETE ADDRESS
  // ===============================

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/${id}`,
        {
          method: "DELETE",

          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete address"
        );
      }

      setMessage("Address deleted successfully");

      await fetchAddresses();
    } catch (err) {
      console.error("DELETE ADDRESS ERROR:", err);
      setError(err.message);
    }
  };

  return (
    <div className="address-page">
      <div className="address-container">

        <h1>My Addresses</h1>

        {message && (
          <div className="success-message">
            {message}
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="address-layout">

          {/* ===============================
              LEFT SIDE - FORM
          =============================== */}

          <div className="address-form-card">

            <h2>
              {editingId
                ? "Edit Address"
                : "Add New Address"}
            </h2>

            <form onSubmit={handleSubmit}>

              {/* Name */}

              <div className="form-group">
                <label>Name</label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  required
                />
              </div>

              {/* Phone */}

              <div className="form-group">
                <label>Phone</label>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  maxLength={10}
                  required
                />
              </div>

              {/* Address */}

              <div className="form-group">
                <label>House / Street Address</label>

                <textarea
                  name="address_line"
                  value={form.address_line}
                  onChange={handleChange}
                  placeholder="Enter your house / flat and street"
                  required
                />
              </div>

              {/* City */}

              <div className="form-row">

                <div className="form-group">
                  <label>City</label>

                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="City"
                    required
                  />
                </div>

                {/* District */}

                <div className="form-group">
                  <label>District</label>

                  <input
                    type="text"
                    name="district"
                    value={form.district}
                    onChange={handleChange}
                    placeholder="District"
                    required
                  />
                </div>

              </div>

              {/* State + PIN */}

              <div className="form-row">

                <div className="form-group">
                  <label>State</label>

                  <input
                    type="text"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="State"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>PIN</label>

                  <input
                    type="text"
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="PIN"
                    maxLength={6}
                    required
                  />
                </div>

              </div>

              {/* Buttons */}

              <div className="form-buttons">

                <button
                  type="submit"
                  className="primary-btn"
                >
                  {editingId
                    ? "Update Address"
                    : "Add Address"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}

              </div>

            </form>
          </div>


          {/* ===============================
              RIGHT SIDE - SAVED ADDRESSES
          =============================== */}

          <div className="saved-address-section">

            <h2>Saved Addresses</h2>

            {loading ? (
              <p>Loading addresses...</p>
            ) : addresses.length === 0 ? (
              <p>No addresses saved.</p>
            ) : (
              addresses.map((address) => (

                <div
                  className="address-card"
                  key={address.id}
                >

                  <h3>
                    {address.name}

                    {address.is_default && (
                      <span className="default-badge">
                        DEFAULT
                      </span>
                    )}
                  </h3>

                  <p>
                    Phone: {address.phone}
                  </p>

                  <p>
                    {address.address_line}
                  </p>

                  <p>
                    {address.city},{" "}
                    {address.district}
                  </p>

                  <p>
                    {address.state} -{" "}
                    {address.pincode}
                  </p>

                  <div className="address-actions">

                    {!address.is_default && (
                      <button
                        className="default-btn"
                        onClick={() =>
                          handleSetDefault(
                            address.id
                          )
                        }
                      >
                        Set Default
                      </button>
                    )}

                    <button
                      className="edit-btn"
                      onClick={() =>
                        handleEdit(address)
                      }
                    >
                      Edit
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() =>
                        handleDelete(address.id)
                      }
                    >
                      Delete
                    </button>

                  </div>

                </div>

              ))
            )}

          </div>

        </div>
      </div>
    </div>
  );
}

export default Address;