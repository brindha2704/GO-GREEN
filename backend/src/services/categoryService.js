const path = require('path');
const fs = require('fs');
const { query } = require('../config/db');

/**
 * Fetch all categories from PostgreSQL
 */
async function getAllCategories() {
  const result = await query(
    `SELECT id, name, slug, description, icon, image, created_at
     FROM categories
     ORDER BY id ASC;`
  );
  return result.rows;
}

/**
 * Fetch single category by ID
 */
async function getCategoryById(id) {
  const result = await query(
    `SELECT id, name, slug, description, icon, image, created_at
     FROM categories
     WHERE id = $1;`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Create a new category in PostgreSQL
 */
async function createCategory({ name, slug, description, icon, image }) {
  if (!name || !name.trim()) {
    const err = new Error('Category name is required.');
    err.status = 400;
    throw err;
  }

  const trimmedName = name.trim();
  let categorySlug = slug
    ? slug.trim()
    : trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  // Check duplicate name or slug
  const dupCheck = await query(
    'SELECT id FROM categories WHERE LOWER(name) = LOWER($1) OR LOWER(slug) = LOWER($2);',
    [trimmedName, categorySlug]
  );
  if (dupCheck.rows.length > 0) {
    const err = new Error(`Category "${trimmedName}" or slug "${categorySlug}" already exists.`);
    err.status = 400;
    throw err;
  }

  const res = await query(
    `INSERT INTO categories (name, slug, description, icon, image)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, slug, description, icon, image, created_at;`,
    [trimmedName, categorySlug, description || '', icon || null, image || null]
  );

  return res.rows[0];
}

/**
 * Update an existing category in PostgreSQL
 */
async function updateCategory(id, { name, slug, description, icon, image }) {
  const existing = await getCategoryById(id);
  if (!existing) return null;

  const updatedName = name !== undefined && name.trim() ? name.trim() : existing.name;
  let updatedSlug = slug !== undefined && slug.trim()
    ? slug.trim()
    : (name ? updatedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : existing.slug);

  // Check duplicate on other categories
  const dupCheck = await query(
    'SELECT id FROM categories WHERE (LOWER(name) = LOWER($1) OR LOWER(slug) = LOWER($2)) AND id != $3;',
    [updatedName, updatedSlug, id]
  );
  if (dupCheck.rows.length > 0) {
    const err = new Error(`Another category with name "${updatedName}" or slug "${updatedSlug}" already exists.`);
    err.status = 400;
    throw err;
  }

  const updatedDesc = description !== undefined ? description : existing.description;
  const updatedIcon = icon !== undefined ? (icon || null) : existing.icon;
  const updatedImage = image !== undefined ? image : existing.image;

  const res = await query(
    `UPDATE categories
     SET name = $1, slug = $2, description = $3, icon = $4, image = $5
     WHERE id = $6
     RETURNING id, name, slug, description, icon, image, created_at;`,
    [updatedName, updatedSlug, updatedDesc, updatedIcon, updatedImage, id]
  );

  // If old image was replaced or cleared, clean up old image file if orphaned
  if (existing.image && existing.image !== updatedImage && existing.image.startsWith('/uploads/categories/')) {
    await deleteUploadedCategoryImageIfOrphan(existing.image);
  }

  return res.rows[0];
}

/**
 * Delete a category with dependency validation
 */
async function deleteCategory(id, { force = false } = {}) {
  const existing = await getCategoryById(id);
  if (!existing) return null;

  // Check product count assigned to this category
  const countRes = await query('SELECT COUNT(*)::int AS count FROM products WHERE category_id = $1;', [id]);
  const productCount = countRes.rows[0].count;

  if (productCount > 0 && !force) {
    const err = new Error(
      `Cannot delete category "${existing.name}" because ${productCount} product(s) are currently assigned to it. Please reassign or delete them first, or confirm safe reassignment.`
    );
    err.status = 400;
    err.productCount = productCount;
    throw err;
  }

  // If force is requested or count is 0, safely set products category_id to NULL
  if (productCount > 0 && force) {
    await query('UPDATE products SET category_id = NULL WHERE category_id = $1;', [id]);
  }

  await query('DELETE FROM categories WHERE id = $1;', [id]);

  // Clean up uploaded category image if orphaned
  if (existing.image && existing.image.startsWith('/uploads/categories/')) {
    await deleteUploadedCategoryImageIfOrphan(existing.image);
  }

  return {
    ...existing,
    reassignedProducts: productCount,
  };
}

/**
 * Safely removes an uploaded category image if no category references it
 */
async function deleteUploadedCategoryImageIfOrphan(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string' || !imageUrl.startsWith('/uploads/categories/')) {
    return false;
  }

  // Check if image is referenced in categories table
  const checkRes = await query(
    'SELECT id FROM categories WHERE image = $1 LIMIT 1;',
    [imageUrl]
  );
  if (checkRes.rows.length > 0) {
    // In use by a category, do not delete
    return false;
  }

  const filename = path.basename(imageUrl);
  const fullPath = path.resolve(__dirname, '../../uploads/categories', filename);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
      return true;
    } catch (err) {
      console.warn(`Failed to unlink category image ${fullPath}:`, err.message);
      return false;
    }
  }
  return false;
}

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  deleteUploadedCategoryImageIfOrphan,
};

