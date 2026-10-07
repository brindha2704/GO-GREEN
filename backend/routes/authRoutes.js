const express = require("express");

const router = express.Router();

const authController = require("../controllers/authController");

// Register
router.post("/register", authController.register);

// Login
router.post("/login", authController.login);

// Logout
router.post("/logout", authController.logout);

// Forgot Password
router.post(
  "/forgot-password",
  authController.forgotPassword
);

// Send OTP
router.post(
  "/send-otp",
  authController.sendOTP
);

// Verify Registration OTP
router.post(
  "/verify-otp",
  authController.verifyOTP
);

// Verify Reset Password OTP
router.post(
  "/verify-reset-otp",
  authController.verifyResetOTP
);

// Reset Password
router.post(
  "/reset-password",
  authController.resetPassword
);

module.exports = router;