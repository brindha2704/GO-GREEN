const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { createOrder, getOrders } = require('../controllers/orderController');

const router = express.Router();

router.use(authMiddleware);

router.post('/', createOrder);
router.get('/', getOrders);

module.exports = router;
