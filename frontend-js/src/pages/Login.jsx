import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    // Name validation
    if (!formData.name.trim()) {
      setMessage("Name is required");
      return;
    }

    // Password validation
    if (!formData.password) {
      setMessage("Password is required");
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            password: formData.password,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        // Save JWT token
        localStorage.setItem("token", data.token);

        // Save user information
        if (data.user) {
          localStorage.setItem(
            "user",
            JSON.stringify(data.user)
          );
        }

        setMessage("Login successful!");

        setTimeout(() => {
          navigate("/profile");
        }, 1000);
      } else {
        setMessage(data.message || "Login failed");
      }
    } catch (error) {
      console.error("Login Error:", error);
      setMessage("Cannot connect to server");
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light p-3">

      <div
        className="container"
        style={{ maxWidth: "1050px" }}
      >
        <div className="row bg-white rounded-4 shadow-lg overflow-hidden">

          {/* LEFT SIDE */}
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
              Welcome
              <br />
              Back.
            </h1>

            <p className="lead text-white-50 mb-4">
              Login to your account and continue
              your sustainable shopping journey.
            </p>

            <div className="mt-3">

              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-leaf fs-4 me-3"></i>
                <span>Discover sustainable products</span>
              </div>

              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-recycle fs-4 me-3"></i>
                <span>Make eco-friendly choices</span>
              </div>

              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-bag-heart fs-4 me-3"></i>
                <span>Enjoy simple shopping</span>
              </div>

              <div className="d-flex align-items-center">
                <i className="bi bi-shield-check fs-4 me-3"></i>
                <span>Secure customer account</span>
              </div>

            </div>

          </div>

          {/* RIGHT SIDE */}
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
                  <i className="bi bi-person fs-2"></i>
                </div>

                <h2 className="fw-bold">
                  Welcome Back
                </h2>

                <p className="text-muted">
                  Login to your GO-GREEN SHOP account
                </p>

              </div>

              {/* LOGIN FORM */}
              <form onSubmit={handleSubmit}>

                {/* NAME */}
                <div className="mb-3">

                  <label className="form-label fw-semibold">
                    Name
                  </label>

                  <div className="input-group">

                    <span className="input-group-text bg-white">
                      <i className="bi bi-person text-success"></i>
                    </span>

                    <input
                      type="text"
                      name="name"
                      className="form-control py-2"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />

                  </div>

                </div>

                {/* PASSWORD */}
                <div className="mb-2">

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
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />

                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() =>
                        setShowPassword(!showPassword)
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

                </div>

                {/* FORGOT PASSWORD */}
                <div className="text-end mb-4">

                  <Link
                    to="/forgot-password"
                    className="text-success text-decoration-none fw-semibold"
                  >
                    Forgot Password?
                  </Link>

                </div>

                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  className="btn btn-success w-100 py-2 fw-semibold rounded-3"
                >
                  <i className="bi bi-box-arrow-in-right me-2"></i>
                  Login
                </button>

              </form>

              {/* MESSAGE */}
              {message && (
                <div
                  className={`alert ${
                    message.includes("successful")
                      ? "alert-success"
                      : "alert-danger"
                  } text-center mt-3 py-2`}
                  role="alert"
                >
                  {message}
                </div>
              )}

              {/* REGISTER */}
              <div className="text-center mt-4">

                <span className="text-muted">
                  Don't have an account?{" "}
                </span>

                <Link
                  to="/register"
                  className="text-success fw-bold text-decoration-none"
                >
                  Register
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

export default Login;