const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  generateDemoToken,
  generateAdminToken,
  getCurrentUser,
} = require('../controllers/authController');

const router = express.Router();

router.post('/demo-token', generateDemoToken);
router.post('/admin-token', generateAdminToken);
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;
