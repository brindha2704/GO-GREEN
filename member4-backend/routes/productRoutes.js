const express = require("express");

const {
    createProduct,
    getProducts,
    getProductById
} = require("../controllers/productController");

const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Public product APIs
router.get("/", getProducts);
router.get("/:id", getProductById);

// Admin-only product creation
router.post("/", adminMiddleware, createProduct);

module.exports = router;