const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
createRazorpayOrder,
verifyRazorpayPayment,
} = require('../controllers/paymentController');

const router = express.Router();

router.use(authMiddleware);

router.post('/create-order', createRazorpayOrder);
router.post('/verify', verifyRazorpayPayment);

module.exports = router;