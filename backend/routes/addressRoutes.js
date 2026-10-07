const express = require("express");

const router = express.Router();

const addressController = require("../controllers/addressController");
const authMiddleware = require("../middleware/authMiddleware");

// ===============================
// ADDRESS
// ===============================

// Add address
router.post(
  "/",
  authMiddleware,
  addressController.addAddress
);

// Get all addresses
router.get(
  "/",
  authMiddleware,
  addressController.getAddresses
);

// Update address
router.put(
  "/:id",
  authMiddleware,
  addressController.updateAddress
);

// Delete address
router.delete(
  "/:id",
  authMiddleware,
  addressController.deleteAddress
);

module.exports = router;