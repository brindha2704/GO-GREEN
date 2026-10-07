import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  // Register user + automatically send OTP
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");

    // Name validation
    if (!formData.name.trim()) {
      setMessage("Please enter your name");
      return;
    }

    // Phone validation
    if (!/^\d{10}$/.test(formData.phone.trim())) {
      setMessage("Phone number must contain exactly 10 digits");
      return;
    }

    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setMessage("Please enter a valid email address");
      return;
    }

    // Password validation
    if (formData.password.length < 6) {
      setMessage("Password must contain at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      console.log("Sending registration request...");

      // =========================
      // STEP 1: REGISTER USER
      // =========================

      const response = await fetch(
        "http://localhost:5000/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            phone: formData.phone.trim(),
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
          }),
        }
      );

      console.log("Registration response status:", response.status);

      const data = await response.json();

      console.log("Registration response:", data);

      // =========================
      // REGISTRATION SUCCESS
      // =========================

      if (response.ok) {
        setMessage("Registration successful. Sending OTP...");

        console.log("Registration successful");
        console.log("Sending OTP to:", formData.phone);

        // =========================
        // STEP 2: SEND OTP
        // =========================

        const otpResponse = await fetch(
          "http://localhost:5000/api/auth/send-otp",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              phone: formData.phone.trim(),
            }),
          }
        );

        console.log("OTP response status:", otpResponse.status);

        const otpData = await otpResponse.json();

        console.log("OTP response:", otpData);

        // =========================
        // OTP SENT SUCCESSFULLY
        // =========================

        if (otpResponse.ok) {
          console.log("OTP sent successfully");

          // Go to Verify OTP page
          navigate("/verify-otp", {
            state: {
              phone: formData.phone.trim(),
            },
          });
        } else {
          setMessage(
            otpData.message || "Registration successful, but OTP could not be sent"
          );
        }
      } else {
        // Registration failed
        setMessage(data.message || "Registration failed");
      }
    } catch (error) {
      console.error("Registration Error:", error);

      setMessage(
        "Cannot connect to server. Make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light p-3">
      <div
        className="container"
        style={{ maxWidth: "1050px" }}
      >
        <div className="row bg-white rounded-4 shadow-lg overflow-hidden">

          {/* ================= LEFT SIDE ================= */}

          <div
            className="col-lg-6 d-none d-lg-flex text-white p-5 flex-column justify-content-center"
            style={{
              background:
                "linear-gradient(135deg, #14532d, #16a34a)",
              minHeight: "650px",
            }}
          >
            <div className="mb-4">
              <h2 className="fw-bold">
                <i className="bi bi-leaf-fill me-2"></i>
                GO-GREEN SHOP
              </h2>
            </div>

            <h1 className="display-5 fw-bold mb-3">
              Start Your
              <br />
              Green Journey.
            </h1>

            <p className="lead text-white-50 mb-4">
              Create your account and discover a smarter,
              more sustainable way to shop.
            </p>

            <div className="mt-3">

              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-leaf fs-4 me-3"></i>
                <span>
                  Discover sustainable products
                </span>
              </div>

              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-recycle fs-4 me-3"></i>
                <span>
                  Make eco-friendly choices
                </span>
              </div>

              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-bag-heart fs-4 me-3"></i>
                <span>
                  Enjoy simple shopping
                </span>
              </div>

              <div className="d-flex align-items-center">
                <i className="bi bi-shield-check fs-4 me-3"></i>
                <span>
                  Secure customer account
                </span>
              </div>

            </div>
          </div>

          {/* ================= RIGHT SIDE ================= */}

          <div className="col-lg-6 p-4 p-md-5">

            <div
              className="mx-auto"
              style={{ maxWidth: "420px" }}
            >

              {/* HEADER */}

              <div className="text-center mb-4">

                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                  style={{
                    width: "65px",
                    height: "65px",
                    background: "#dcfce7",
                    color: "#15803d",
                  }}
                >
                  <i className="bi bi-person-plus fs-2"></i>
                </div>

                <h2 className="fw-bold">
                  Create Account
                </h2>

                <p className="text-muted">
                  Join GO-GREEN SHOP today
                </p>

              </div>

              {/* ================= REGISTER FORM ================= */}

              <form onSubmit={handleSubmit}>

                {/* NAME */}

                <div className="mb-3">

                  <label className="form-label fw-semibold">
                    Full Name
                  </label>

                  <div className="input-group">

                    <span className="input-group-text bg-white">
                      <i className="bi bi-person text-success"></i>
                    </span>

                    <input
                      type="text"
                      name="name"
                      className="form-control py-2"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />

                  </div>

                </div>

                {/* PHONE */}

                <div className="mb-3">

                  <label className="form-label fw-semibold">
                    Phone Number
                  </label>

                  <div className="input-group">

                    <span className="input-group-text bg-white">
                      <i className="bi bi-phone text-success"></i>
                    </span>

                    <input
                      type="tel"
                      name="phone"
                      className="form-control py-2"
                      placeholder="Enter 10 digit phone number"
                      value={formData.phone}
                      onChange={handleChange}
                      maxLength={10}
                      inputMode="numeric"
                      required
                    />

                  </div>

                </div>

                {/* EMAIL */}

                <div className="mb-3">

                  <label className="form-label fw-semibold">
                    Email
                  </label>

                  <div className="input-group">

                    <span className="input-group-text bg-white">
                      <i className="bi bi-envelope text-success"></i>
                    </span>

                    <input
                      type="email"
                      name="email"
                      className="form-control py-2"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />

                  </div>

                </div>

                {/* PASSWORD */}

                <div className="mb-4">

                  <label className="form-label fw-semibold">
                    Password
                  </label>

                  <div className="input-group">

                    <span className="input-group-text bg-white">
                      <i className="bi bi-lock text-success"></i>
                    </span>

                    <input
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      name="password"
                      className="form-control py-2"
                      placeholder="Create a password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />

                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() =>
                        setShowPassword(
                          !showPassword
                        )
                      }
                    >
                      <i
                        className={
                          showPassword
                            ? "bi bi-eye-slash"
                            : "bi bi-eye"
                        }
                      ></i>
                    </button>

                  </div>

                  <small className="text-muted">
                    Password must contain at least 6 characters.
                  </small>

                </div>

                {/* MESSAGE */}

                {message && (
                  <div
                    className={`alert ${
                      message.includes("successful") ||
                      message.includes("Sending OTP")
                        ? "alert-success"
                        : "alert-danger"
                    } text-center py-2`}
                    role="alert"
                  >
                    {message}
                  </div>
                )}

                {/* CREATE ACCOUNT BUTTON */}

                <button
                  type="submit"
                  className="btn btn-success w-100 py-2 fw-semibold rounded-3"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>

                      Creating Account...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-person-plus me-2"></i>
                      Create Account
                    </>
                  )}
                </button>

              </form>

              {/* LOGIN */}

              <div className="text-center mt-4">

                <span className="text-muted">
                  Already have an account?{" "}
                </span>

                <Link
                  to="/login"
                  className="text-success fw-bold text-decoration-none"
                >
                  Login
                </Link>

              </div>

              {/* SECURITY */}

              <div className="text-center mt-4">

                <small className="text-muted">
                  <i className="bi bi-shield-check me-1"></i>
                  Your information is secure
                </small>

              </div>

            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

export default Register;