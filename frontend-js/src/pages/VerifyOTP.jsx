import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

function VerifyOTP() {
  const navigate = useNavigate();
  const location = useLocation();

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const phone = location.state?.phone || "";

  const handleVerify = async (e) => {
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
      console.log("Verifying OTP for:", phone);

      const response = await fetch(
        "http://localhost:5000/api/auth/verify-otp",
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

      console.log("Verify OTP response:", data);

      if (response.ok) {
        setMessage("OTP verified successfully!");

        setTimeout(() => {
          navigate("/login");
        }, 1000);
      } else {
        setMessage(data.message || "OTP verification failed");
      }
    } catch (error) {
      console.error("Verify OTP Error:", error);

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
        className="card shadow-lg border-0 rounded-4 p-4"
        style={{
          maxWidth: "420px",
          width: "100%",
        }}
      >
        <div className="text-center mb-4">
          <h2 className="fw-bold">
            Verify OTP
          </h2>

          <p className="text-muted">
            Enter the 6-digit OTP sent to your email
          </p>

          <p className="fw-bold">
            {phone}
          </p>
        </div>

        <form onSubmit={handleVerify}>
          <div className="mb-3">
            <label className="form-label fw-semibold">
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
            className="btn btn-success w-100 py-2"
            disabled={loading}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default VerifyOTP;