const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const {
  getDashboardStats,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/adminController');

const router = express.Router();

// All admin routes require valid JWT auth with admin role
router.use(authMiddleware, adminMiddleware);

router.get('/stats', getDashboardStats);
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

module.exports = router;
