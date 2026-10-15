const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { uploadCategoryImage: uploadCategoryImageMiddleware } = require('../middleware/uploadMiddleware');
const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  uploadCategoryImage,
  deleteUploadedImage,
} = require('../controllers/categoryController');

const router = express.Router();

// Public routes
router.get('/', getCategories);

// Category image upload (must be defined before /:id to avoid route shadowing)
router.post('/upload-image', authMiddleware, adminMiddleware, uploadCategoryImageMiddleware, uploadCategoryImage);
router.delete('/upload-image', authMiddleware, adminMiddleware, deleteUploadedImage);

router.get('/:id', getCategoryById);

// Admin-protected CRUD routes
router.post('/', authMiddleware, adminMiddleware, createCategory);
router.put('/:id', authMiddleware, adminMiddleware, updateCategory);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCategory);

module.exports = router;

