const productService = require('../services/productService');

/**
 * GET /api/products
 */
async function getProducts(req, res, next) {
  try {
    const { category, search, minPrice, maxPrice, sort, page, limit } = req.query;
    const result = await productService.getProducts({
      category,
      search,
      minPrice,
      maxPrice,
      sort,
      page,
      limit,
    });
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/:id
 */
async function getProductById(req, res, next) {
  try {
    const { id } = req.params;
    const productId = parseInt(id, 10);

    if (isNaN(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid product ID. ID must be a positive integer.',
      });
    }

    const product = await productService.getProductById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        error: `Product with ID ${productId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Validate size variants array for duplicates and valid non-negative fields
 */
function validateVariants(variants) {
  if (!Array.isArray(variants)) return null;
  const seenSizes = new Set();
  for (const v of variants) {
    if (!v) continue;
    const sizeName = (v.size || '').trim();
    if (!sizeName) {
      return 'Each variant must specify a valid size name.';
    }
    const lower = sizeName.toLowerCase();
    if (seenSizes.has(lower)) {
      return `Duplicate size name '${sizeName}' found. Each size must be unique.`;
    }
    seenSizes.add(lower);
    if (v.price !== undefined && (isNaN(Number(v.price)) || Number(v.price) < 0)) {
      return `Variant '${sizeName}' must have a valid non-negative price.`;
    }
    if (v.stockQuantity !== undefined && (isNaN(Number(v.stockQuantity)) || Number(v.stockQuantity) < 0)) {
      return `Variant '${sizeName}' stock quantity cannot be negative.`;
    }
  }
  return null;
}

/**
 * POST /api/products (Admin Only)
 */
async function createProduct(req, res, next) {
  try {
    const { name, price, stockQuantity } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Product name is required.',
      });
    }
    if (price === undefined || isNaN(Number(price)) || Number(price) < 0) {
      return res.status(400).json({
        success: false,
        error: 'A valid non-negative product price is required.',
      });
    }
    if (stockQuantity !== undefined && (isNaN(Number(stockQuantity)) || Number(stockQuantity) < 0)) {
      return res.status(400).json({
        success: false,
        error: 'Stock quantity cannot be negative.',
      });
    }

    const variantError = validateVariants(req.body.variants);
    if (variantError) {
      return res.status(400).json({
        success: false,
        error: variantError,
      });
    }

    const createdProduct = await productService.createProduct(req.body);
    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: createdProduct,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/products/:id (Admin Only)
 */
async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const productId = parseInt(id, 10);

    if (isNaN(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid product ID.',
      });
    }

    const { name, price, stockQuantity } = req.body || {};
    if (name !== undefined && (!name || !name.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Product name cannot be empty.',
      });
    }
    if (price !== undefined && (isNaN(Number(price)) || Number(price) < 0)) {
      return res.status(400).json({
        success: false,
        error: 'A valid non-negative product price is required.',
      });
    }
    if (stockQuantity !== undefined && (isNaN(Number(stockQuantity)) || Number(stockQuantity) < 0)) {
      return res.status(400).json({
        success: false,
        error: 'Stock quantity cannot be negative.',
      });
    }

    if (req.body.variants !== undefined) {
      const variantError = validateVariants(req.body.variants);
      if (variantError) {
        return res.status(400).json({
          success: false,
          error: variantError,
        });
      }
    }

    const updated = await productService.updateProduct(productId, req.body);
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: `Product with ID ${productId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: updated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/products/:id (Admin Only)
 */
async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const productId = parseInt(id, 10);

    if (isNaN(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid product ID.',
      });
    }

    const deleted = await productService.deleteProduct(productId);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: `Product with ID ${productId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
      productId,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/upload-image (Admin Only)
 */
async function uploadProductImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No image file was received.',
      });
    }

    const filename = req.file.filename;
    const imageUrl = `/uploads/products/${filename}`;

    res.status(200).json({
      success: true,
      imageUrl,
      imageUrls: [imageUrl],
      filename,
      filenames: [filename],
      message: 'Product image uploaded successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/upload-images (Admin Only - up to 5 images)
 */
async function uploadProductImages(req, res, next) {
  try {
    const files = req.verifiedFiles || (req.files ? (Array.isArray(req.files) ? req.files : Object.values(req.files).flat()) : []);
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No image files were received.',
      });
    }

    const imageUrls = files.map((f) => `/uploads/products/${f.filename}`);
    const filenames = files.map((f) => f.filename);

    res.status(200).json({
      success: true,
      imageUrls,
      filenames,
      imageUrl: imageUrls[0],
      filename: filenames[0],
      message: `${files.length} product image(s) uploaded successfully.`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/products/upload-image (Admin Only)
 * Supports single imageUrl or array imageUrls
 */
async function deleteUploadedImage(req, res, next) {
  try {
    const { imageUrl, imageUrls } = req.body || {};
    const urls = Array.isArray(imageUrls)
      ? imageUrls.filter((u) => u && typeof u === 'string')
      : (imageUrl && typeof imageUrl === 'string' ? [imageUrl] : []);

    if (urls.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'imageUrl or imageUrls is required.',
      });
    }

    let deletedCount = 0;
    for (const u of urls) {
      const deleted = await productService.deleteUploadedImageIfOrphan(u);
      if (deleted) deletedCount++;
    }

    res.status(200).json({
      success: true,
      deletedCount,
      deleted: deletedCount > 0,
      message: deletedCount > 0
        ? `Cleaned up ${deletedCount} unused image(s).`
        : 'Image(s) are either in use by a product or not found.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  uploadProductImages,
  deleteUploadedImage,
};
