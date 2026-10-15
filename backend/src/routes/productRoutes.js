const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const {
  uploadProductImage: uploadImageMiddleware,
  uploadProductImages: uploadImagesMiddleware,
} = require('../middleware/uploadMiddleware');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  uploadProductImages,
  deleteUploadedImage,
} = require('../controllers/productController');

const router = express.Router();

// Public routes for product catalog
router.get('/', getProducts);
router.get('/:id', getProductById);

// Protected routes for administrator management
router.post('/upload-image', authMiddleware, adminMiddleware, uploadImageMiddleware, uploadProductImage);
router.post('/upload-images', authMiddleware, adminMiddleware, uploadImagesMiddleware, uploadProductImages);
router.delete('/upload-image', authMiddleware, adminMiddleware, deleteUploadedImage);
router.post('/', authMiddleware, adminMiddleware, createProduct);
router.put('/:id', authMiddleware, adminMiddleware, updateProduct);
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
