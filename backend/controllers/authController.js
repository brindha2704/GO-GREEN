const pool = require("../config/database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

// =====================================================
// REGISTER
// =====================================================

const register = async (req, res) => {
  try {
    console.log("REGISTER REQUEST RECEIVED");
    console.log("BODY:", req.body);

    const { name, phone, email, password } = req.body;

    // Required fields
    if (!name || !phone || !email || !password) {
      return res.status(400).json({
        message: "Name, phone, email and password are required",
      });
    }

    // Clean values
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Phone validation
    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Phone number must contain exactly 10 digits",
      });
    }

    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        message: "Invalid email address",
      });
    }

    // Password validation
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    // Check phone
    const phoneCheck = await pool.query(
      "SELECT id FROM users WHERE phone = $1",
      [cleanPhone]
    );

    if (phoneCheck.rows.length > 0) {
      return res.status(409).json({
        message: "Phone number already registered",
      });
    }

    // Check email
    const emailCheck = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [cleanEmail]
    );

    if (emailCheck.rows.length > 0) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert user
    const result = await pool.query(
      `INSERT INTO users
       (name, phone, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, phone, email, is_verified, created_at`,
      [
        cleanName,
        cleanPhone,
        cleanEmail,
        passwordHash,
      ]
    );

    console.log("REGISTRATION SUCCESS");

    return res.status(201).json({
      message: "Registration successful",
      user: result.rows[0],
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error);

    return res.status(500).json({
      message: "Registration failed",
      error: error.message,
    });
  }
};

// =====================================================
// LOGIN
// =====================================================

const login = async (req, res) => {
  try {
    const { name, password } = req.body;

    if (!name || !password) {
      return res.status(400).json({
        message: "Name and password are required",
      });
    }

    const cleanName = name.trim();

    const result = await pool.query(
      `SELECT
        id,
        name,
        phone,
        email,
        password_hash,
        is_verified,
        created_at
       FROM users
       WHERE name = $1`,
      [cleanName]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid name or password",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid name or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "JWT_SECRET is missing",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        phone: user.phone,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        is_verified: user.is_verified,
        created_at: user.created_at,
      },
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
};

// =====================================================
// LOGOUT
// =====================================================

const logout = async (req, res) => {
  return res.status(200).json({
    message: "Logout successful",
  });
};

// =====================================================
// FORGOT PASSWORD
// SEND OTP TO REGISTERED EMAIL
// =====================================================

const forgotPassword = async (req, res) => {
  try {
    console.log("FORGOT PASSWORD REQUEST RECEIVED");
    console.log("BODY:", req.body);

    const { phone } = req.body;

    // Validate phone
    if (!phone) {
      return res.status(400).json({
        message: "Phone number is required",
      });
    }

    const cleanPhone = phone.trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Phone number must contain exactly 10 digits",
      });
    }

    // Find registered user
    const result = await pool.query(
      `SELECT id, name, phone, email
       FROM users
       WHERE phone = $1`,
      [cleanPhone]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = result.rows[0];

    // Check registered email
    if (!user.email) {
      return res.status(400).json({
        message: "Registered email not found",
      });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // OTP expires in 5 minutes
    const expiresAt = new Date(
      Date.now() + 5 * 60 * 1000
    );

    // Delete previous OTP
    await pool.query(
      `DELETE FROM otp
       WHERE user_id = $1`,
      [user.id]
    );

    // Save OTP
    await pool.query(
      `INSERT INTO otp
       (user_id, otp, expires_at, is_verified)
       VALUES ($1, $2, $3, FALSE)`,
      [
        user.id,
        otp,
        expiresAt,
      ]
    );

    // Gmail transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });

    // Send OTP to registered email
    await transporter.sendMail({
      from: `"GO-GREEN SHOP" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: "GO-GREEN SHOP - Password Reset OTP",

      text: `Hello ${user.name},

You requested to reset your GO-GREEN SHOP password.

Your OTP is:

${otp}

This OTP will expire in 5 minutes.

If you did not request a password reset, please ignore this email.

Thank you,
GO-GREEN SHOP`,
    });

    console.log("=================================");
    console.log("PASSWORD RESET OTP SENT");
    console.log("User:", user.name);
    console.log("Email:", user.email);
    console.log("OTP:", otp);
    console.log("Expires:", expiresAt);
    console.log("=================================");

    return res.status(200).json({
      message: "OTP sent successfully to your registered email",
    });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);

    return res.status(500).json({
      message: "Failed to send password reset OTP",
      error: error.message,
    });
  }
};

// =====================================================
// SEND OTP
// REGISTRATION VERIFICATION
// =====================================================

const sendOTP = async (req, res) => {
  try {
    console.log("SEND OTP REQUEST RECEIVED");
    console.log("BODY:", req.body);

    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({
        message: "Phone number is required",
      });
    }

    const cleanPhone = phone.trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Phone number must contain exactly 10 digits",
      });
    }

    // Find user
    const userResult = await pool.query(
      `SELECT id, name, phone, email, is_verified
       FROM users
       WHERE phone = $1`,
      [cleanPhone]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = userResult.rows[0];

    // Already verified
    if (user.is_verified) {
      return res.status(400).json({
        message: "User is already verified",
      });
    }

    // Check email
    if (!user.email) {
      return res.status(400).json({
        message: "Registered email not found",
      });
    }

    // Generate OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // Expires after 5 minutes
    const expiresAt = new Date(
      Date.now() + 5 * 60 * 1000
    );

    // Delete previous OTP
    await pool.query(
      `DELETE FROM otp
       WHERE user_id = $1`,
      [user.id]
    );

    // Save OTP
    await pool.query(
      `INSERT INTO otp
       (user_id, otp, expires_at, is_verified)
       VALUES ($1, $2, $3, FALSE)`,
      [
        user.id,
        otp,
        expiresAt,
      ]
    );

    // Gmail transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });

    // Send registration OTP
    await transporter.sendMail({
      from: `"GO-GREEN SHOP" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: "GO-GREEN SHOP - Email Verification OTP",

      text: `Hello ${user.name},

Thank you for registering with GO-GREEN SHOP.

Your email verification OTP is:

${otp}

This OTP will expire in 5 minutes.

Please do not share this OTP with anyone.

Thank you,
GO-GREEN SHOP`,
    });

    console.log("=================================");
    console.log("REGISTRATION OTP SENT");
    console.log("User:", user.name);
    console.log("Email:", user.email);
    console.log("OTP:", otp);
    console.log("Expires:", expiresAt);
    console.log("=================================");

    return res.status(200).json({
      message: "OTP sent successfully to your registered email",
    });

  } catch (error) {
    console.error("SEND OTP ERROR:", error);

    return res.status(500).json({
      message: "Failed to send OTP",
      error: error.message,
    });
  }
};

// =====================================================
// VERIFY REGISTRATION OTP
// =====================================================

const verifyOTP = async (req, res) => {
  try {
    console.log("VERIFY OTP REQUEST RECEIVED");
    console.log("BODY:", req.body);

    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({
        message: "Phone number and OTP are required",
      });
    }

    const cleanPhone = phone.trim();
    const cleanOTP = otp.toString().trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Invalid phone number",
      });
    }

    if (!/^\d{6}$/.test(cleanOTP)) {
      return res.status(400).json({
        message: "OTP must contain exactly 6 digits",
      });
    }

    // Find user
    const userResult = await pool.query(
      `SELECT id, name, phone, is_verified
       FROM users
       WHERE phone = $1`,
      [cleanPhone]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = userResult.rows[0];

    // Find latest OTP
    const otpResult = await pool.query(
      `SELECT id, otp, expires_at, is_verified
       FROM otp
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({
        message: "OTP not found. Please request a new OTP",
      });
    }

    const otpRecord = otpResult.rows[0];

    // Already used
    if (otpRecord.is_verified) {
      return res.status(400).json({
        message: "OTP has already been used",
      });
    }

    // Compare OTP
    if (otpRecord.otp !== cleanOTP) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // Check expiration
    if (new Date(otpRecord.expires_at) < new Date()) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new OTP",
      });
    }

    // Mark OTP verified
    await pool.query(
      `UPDATE otp
       SET is_verified = TRUE
       WHERE id = $1`,
      [otpRecord.id]
    );

    // Mark user verified
    await pool.query(
      `UPDATE users
       SET is_verified = TRUE
       WHERE id = $1`,
      [user.id]
    );

    console.log("OTP VERIFIED SUCCESSFULLY");

    return res.status(200).json({
      message: "OTP verified successfully",
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
      },
    });

  } catch (error) {
    console.error("VERIFY OTP ERROR:", error);

    return res.status(500).json({
      message: "OTP verification failed",
      error: error.message,
    });
  }
};

// =====================================================
// VERIFY RESET PASSWORD OTP
// =====================================================

const verifyResetOTP = async (req, res) => {
  try {
    console.log("VERIFY RESET OTP REQUEST RECEIVED");
    console.log("BODY:", req.body);

    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({
        message: "Phone number and OTP are required",
      });
    }

    const cleanPhone = phone.trim();
    const cleanOTP = otp.toString().trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Invalid phone number",
      });
    }

    if (!/^\d{6}$/.test(cleanOTP)) {
      return res.status(400).json({
        message: "OTP must contain exactly 6 digits",
      });
    }

    // Find user
    const userResult = await pool.query(
      `SELECT id, name, phone, email
       FROM users
       WHERE phone = $1`,
      [cleanPhone]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = userResult.rows[0];

    // Find latest OTP
    const otpResult = await pool.query(
      `SELECT id, otp, expires_at, is_verified
       FROM otp
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({
        message: "OTP not found. Please request a new OTP",
      });
    }

    const otpRecord = otpResult.rows[0];

    // Check if already used
    if (otpRecord.is_verified) {
      return res.status(400).json({
        message: "OTP has already been used",
      });
    }

    // Compare OTP
    if (otpRecord.otp !== cleanOTP) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // Check expiration
    if (new Date(otpRecord.expires_at) < new Date()) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new OTP",
      });
    }

    // Mark OTP as verified
    await pool.query(
      `UPDATE otp
       SET is_verified = TRUE
       WHERE id = $1`,
      [otpRecord.id]
    );

    console.log("RESET PASSWORD OTP VERIFIED");

    return res.status(200).json({
      message: "OTP verified successfully",
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
      },
    });

  } catch (error) {
    console.error("VERIFY RESET OTP ERROR:", error);

    return res.status(500).json({
      message: "Reset OTP verification failed",
      error: error.message,
    });
  }
};

// =====================================================
// RESET PASSWORD
// =====================================================

const resetPassword = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        message: "Phone and new password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const passwordHash = await bcrypt.hash(
      password,
      10
    );

    const result = await pool.query(
      `UPDATE users
       SET password_hash = $1
       WHERE phone = $2
       RETURNING id, name, phone, email`,
      [
        passwordHash,
        phone.trim(),
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "Password reset successful",
      user: result.rows[0],
    });

  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);

    return res.status(500).json({
      message: "Password reset failed",
      error: error.message,
    });
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  register,
  login,
  logout,
  forgotPassword,
  sendOTP,
  verifyOTP,
  verifyResetOTP,
  resetPassword,
};