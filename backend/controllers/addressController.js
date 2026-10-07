const pool = require("../config/database");

// ===============================
// ADD ADDRESS
// ===============================

const addAddress = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      name,
      phone,
      address_line,
      city,
      district,
      state,
      pincode,
    } = req.body;

    if (
      !name ||
      !phone ||
      !address_line ||
      !city ||
      !district ||
      !state ||
      !pincode
    ) {
      return res.status(400).json({
        message: "All address fields are required",
      });
    }

    const result = await pool.query(
      `INSERT INTO addresses
       (
         user_id,
         name,
         phone,
         address_line,
         city,
         district,
         state,
         pincode
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        userId,
        name,
        phone,
        address_line,
        city,
        district,
        state,
        pincode,
      ]
    );

    res.status(201).json({
      message: "Address added successfully",
      address: result.rows[0],
    });
  } catch (error) {
    console.error("ADD ADDRESS ERROR:", error);

    res.status(500).json({
      message: "Failed to add address",
      error: error.message,
    });
  }
};


// ===============================
// GET ADDRESSES
// ===============================

const getAddresses = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT *
       FROM addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [userId]
    );

    res.json({
      addresses: result.rows,
    });
  } catch (error) {
    console.error("GET ADDRESSES ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch addresses",
    });
  }
};


// ===============================
// UPDATE ADDRESS
// ===============================

const updateAddress = async (req, res) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;

    const {
      name,
      phone,
      address_line,
      city,
      district,
      state,
      pincode,
    } = req.body;

    const result = await pool.query(
      `UPDATE addresses
       SET name = $1,
           phone = $2,
           address_line = $3,
           city = $4,
           district = $5,
           state = $6,
           pincode = $7
       WHERE id = $8
       AND user_id = $9
       RETURNING *`,
      [
        name,
        phone,
        address_line,
        city,
        district,
        state,
        pincode,
        addressId,
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Address not found",
      });
    }

    res.json({
      message: "Address updated successfully",
      address: result.rows[0],
    });
  } catch (error) {
    console.error("UPDATE ADDRESS ERROR:", error);

    res.status(500).json({
      message: "Failed to update address",
      error: error.message,
    });
  }
};


// ===============================
// DELETE ADDRESS
// ===============================

const deleteAddress = async (req, res) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;

    const result = await pool.query(
      `DELETE FROM addresses
       WHERE id = $1
       AND user_id = $2
       RETURNING *`,
      [addressId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Address not found",
      });
    }

    res.json({
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("DELETE ADDRESS ERROR:", error);

    res.status(500).json({
      message: "Failed to delete address",
      error: error.message,
    });
  }
};


// ===============================
// SET DEFAULT ADDRESS
// ===============================

const setDefaultAddress = async (req, res) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;

    await pool.query(
      `UPDATE addresses
       SET is_default = false
       WHERE user_id = $1`,
      [userId]
    );

    const result = await pool.query(
      `UPDATE addresses
       SET is_default = true
       WHERE id = $1
       AND user_id = $2
       RETURNING *`,
      [addressId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Address not found",
      });
    }

    res.json({
      message: "Default address updated successfully",
      address: result.rows[0],
    });
  } catch (error) {
    console.error("SET DEFAULT ADDRESS ERROR:", error);

    res.status(500).json({
      message: "Failed to set default address",
      error: error.message,
    });
  }
};


// ===============================
// EXPORT
// ===============================

module.exports = {
  addAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};