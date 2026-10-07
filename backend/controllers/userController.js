const pool = require("../config/database");

// ===============================
// GET PROFILE
// ===============================
const getProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "User ID not found in token",
      });
    }

    const result = await pool.query(
      `SELECT id, name, phone, email, is_verified, created_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "Profile fetched successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("PROFILE ERROR:", error.message);

    return res.status(500).json({
      message: "Failed to fetch profile",
    });
  }
};


// ===============================
// UPDATE PROFILE
// ===============================
const updateProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "User ID not found in token",
      });
    }

    const { name, email } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Name is required",
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET name = $1,
           email = $2
       WHERE id = $3
       RETURNING id, name, phone, email, is_verified, created_at`,
      [
        name.trim(),
        email.trim(),
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error.message);
    console.error("DETAIL:", error.detail);

    return res.status(500).json({
      message: "Failed to update profile",
    });
  }
};


// ===============================
// ADD ADDRESS
// ===============================
const addAddress = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "User ID not found in token",
      });
    }

    const {
      address_line,
      city,
      state,
      pincode,
      is_default = false,
    } = req.body || {};

    if (
      typeof address_line !== "string" ||
      !address_line.trim() ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof state !== "string" ||
      !state.trim() ||
      !pincode ||
      !String(pincode).trim()
    ) {
      return res.status(400).json({
        message: "Address line, city, state and pincode are required",
      });
    }

    const result = await pool.query(
      `INSERT INTO addresses
       (user_id, address_line, city, state, pincode, is_default)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        userId,
        address_line.trim(),
        city.trim(),
        state.trim(),
        String(pincode).trim(),
        is_default === true,
      ]
    );

    return res.status(201).json({
      message: "Address added successfully",
      address: result.rows[0],
    });
  } catch (error) {
    console.error("ADDRESS ERROR:", error.message);
    console.error("DETAIL:", error.detail);
    console.error("COLUMN:", error.column);
    console.error("CONSTRAINT:", error.constraint);
    console.error("TABLE:", error.table);

    return res.status(500).json({
      message: "Failed to add address",
    });
  }
};


// ===============================
// GET ALL ADDRESSES
// ===============================
const getAddresses = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "User ID not found in token",
      });
    }

    const result = await pool.query(
      `SELECT id, address_line, city, state, pincode,
              is_default, created_at
       FROM addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [userId]
    );

    return res.status(200).json({
      message: "Addresses fetched successfully",
      addresses: result.rows,
    });
  } catch (error) {
    console.error("GET ADDRESSES ERROR:", error.message);

    return res.status(500).json({
      message: "Failed to fetch addresses",
    });
  }
};


// ===============================
// EXPORT
// ===============================
module.exports = {
  getProfile,
  updateProfile,
  addAddress,
  getAddresses,
};