import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

function VerifyResetOTP() {
  const navigate = useNavigate();
  const location = useLocation();

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const phone = location.state?.phone || "";

  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    setMessage("");

    const cleanOTP = otp.trim();

    if (!phone) {
      setMessage("Phone number not found");
      return;
    }

    if (!/^\d{6}$/.test(cleanOTP)) {
      setMessage("OTP must contain exactly 6 digits");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/verify-reset-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone: phone,
            otp: cleanOTP,
          }),
        }
      );

      const data = await response.json();

      console.log("Reset OTP response:", data);

      if (response.ok) {
        setMessage("OTP verified successfully!");

        setTimeout(() => {
          navigate("/reset-password", {
            state: {
              phone: phone,
            },
          });
        }, 1000);
      } else {
        setMessage(
          data.message || "Invalid OTP"
        );
      }
    } catch (error) {
      console.error("Verify Reset OTP Error:", error);

      setMessage(
        "Cannot connect to server"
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
          Verify OTP
        </h2>

        <p className="text-center text-muted">
          Enter the OTP sent to your registered email
        </p>

        <p className="text-center fw-bold">
          {phone}
        </p>

        <form onSubmit={handleVerifyOTP}>
          <div className="mb-3">
            <label className="form-label">
              OTP
            </label>

            <input
              type="text"
              className="form-control"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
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
              ? "Verifying..."
              : "Verify OTP"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default VerifyResetOTP;