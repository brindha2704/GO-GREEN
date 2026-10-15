const categoryService = require('../services/categoryService');

/**
 * GET /api/categories
 */
async function getCategories(req, res, next) {
  try {
    const categories = await categoryService.getAllCategories();
    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/categories/:id
 */
async function getCategoryById(req, res, next) {
  try {
    const { id } = req.params;
    const catId = parseInt(id, 10);
    if (isNaN(catId) || catId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category ID.',
      });
    }

    const category = await categoryService.getCategoryById(catId);
    if (!category) {
      return res.status(404).json({
        success: false,
        error: `Category with ID ${catId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      category,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/categories (Admin Only)
 */
async function createCategory(req, res, next) {
  try {
    const { name, slug, description, icon, image } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Category name is required.',
      });
    }

    const created = await categoryService.createCategory({
      name,
      slug,
      description,
      icon,
      image,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category: created,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/categories/:id (Admin Only)
 */
async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const catId = parseInt(id, 10);
    if (isNaN(catId) || catId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category ID.',
      });
    }

    const updated = await categoryService.updateCategory(catId, req.body || {});
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: `Category with ID ${catId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      category: updated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/categories/:id (Admin Only)
 */
async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const catId = parseInt(id, 10);
    if (isNaN(catId) || catId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category ID.',
      });
    }

    const force = req.query.force === 'true' || req.body?.force === true;
    const deleted = await categoryService.deleteCategory(catId, { force });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: `Category with ID ${catId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      message: `Category "${deleted.name}" deleted successfully.`,
      categoryId: catId,
      reassignedProducts: deleted.reassignedProducts,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/categories/upload-image (Admin Only)
 */
async function uploadCategoryImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No image file was received.',
      });
    }

    const filename = req.file.filename;
    const imageUrl = `/uploads/categories/${filename}`;

    res.status(200).json({
      success: true,
      imageUrl,
      filename,
      message: 'Category image uploaded successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/categories/upload-image (Admin Only)
 */
async function deleteUploadedImage(req, res, next) {
  try {
    const { imageUrl } = req.body || {};
    if (!imageUrl || typeof imageUrl !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'imageUrl is required.',
      });
    }

    const deleted = await categoryService.deleteUploadedCategoryImageIfOrphan(imageUrl);
    res.status(200).json({
      success: true,
      deleted,
      message: deleted
        ? 'Unused category image removed successfully.'
        : 'Image is either in use by a category or not found.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  uploadCategoryImage,
  deleteUploadedImage,
};

