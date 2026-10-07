import { useState } from "react";
import { useNavigate } from "react-router-dom";

function ForgotPassword() {
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async (e) => {
    e.preventDefault();

    setMessage("");

    const cleanPhone = phone.trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      setMessage("Phone number must contain exactly 10 digits");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/forgot-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone: cleanPhone,
          }),
        }
      );

      const data = await response.json();

      console.log("Forgot Password response:", data);

      if (response.ok) {
        setMessage("OTP sent to your registered email!");

        setTimeout(() => {
          navigate("/verify-reset-otp", {
            state: {
              phone: cleanPhone,
            },
          });
        }, 1000);
      } else {
        setMessage(
          data.message || "Failed to send OTP"
        );
      }
    } catch (error) {
      console.error("Forgot Password Error:", error);

      setMessage(
        "Cannot connect to server. Make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div
        className="card shadow p-4 mx-auto"
        style={{ maxWidth: "400px" }}
      >
        <h2 className="text-center mb-3">
          Forgot Password
        </h2>

        <p className="text-center text-muted">
          Enter your registered phone number
        </p>

        <form onSubmit={handleSendOTP}>
          <div className="mb-3">
            <label className="form-label">
              Phone Number
            </label>

            <input
              type="tel"
              className="form-control"
              placeholder="Enter 10 digit phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={10}
              inputMode="numeric"
              required
            />
          </div>

          {message && (
            <div className="alert alert-info text-center">
              {message}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-success w-100"
            disabled={loading}
          >
            {loading
              ? "Sending OTP..."
              : "Send OTP"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ForgotPassword;