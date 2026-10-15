
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const {
  createOrder,
  getOrders,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');

const router = express.Router();

// All order routes require authentication.
router.use(authMiddleware);

// Customer routes — keep existing checkout and order history.
router.post('/', createOrder);
router.get('/', getOrders);

// Admin-only routes.
router.get('/admin/all', adminMiddleware, getAllOrders);
router.patch('/admin/:id/status', adminMiddleware, updateOrderStatus);

module.exports = router;
