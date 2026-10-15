const { query } = require('../config/db');

/**
 * Fetch wishlist items for authenticated user
 */
async function getUserWishlist(userId) {
  const wishlistQuery = `
    SELECT
      wi.id AS "wishlistItemId",
      wi.created_at AS "wishlistedAt",
      p.id,
      p.name,
      p.slug,
      p.price,
      p.old_price AS "oldPrice",
      p.discount,
      p.image,
      p.images,
      p.rating,
      p.reviews_count AS "reviewsCount",
      p.in_stock AS "inStock",
      c.name AS "categoryName",
      c.slug AS "categorySlug"
    FROM wishlist_items wi
    JOIN products p ON wi.product_id = p.id
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE wi.user_id = $1
    ORDER BY wi.id DESC;
  `;
  const result = await query(wishlistQuery, [userId]);
  return result.rows;
}

/**
 * Add a product to wishlist
 */
async function addToWishlist(userId, productId) {
  const prodIdNum = parseInt(productId, 10);
  if (isNaN(prodIdNum) || prodIdNum <= 0) {
    const err = new Error('Invalid productId. It must be a positive integer.');
    err.status = 400;
    throw err;
  }

  const prodRes = await query(
    'SELECT id, name, price, image FROM products WHERE id = $1;',
    [prodIdNum]
  );

  if (prodRes.rows.length === 0) {
    const err = new Error(`Product with ID ${prodIdNum} does not exist.`);
    err.status = 404;
    throw err;
  }

  await query(
    `INSERT INTO wishlist_items (user_id, product_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, product_id) DO NOTHING;`,
    [userId, prodIdNum]
  );

  return prodIdNum;
}

/**
 * Remove a product from wishlist
 */
async function removeFromWishlist(userId, productId) {
  const prodIdNum = parseInt(productId, 10);
  if (isNaN(prodIdNum) || prodIdNum <= 0) {
    const err = new Error('Invalid productId. It must be a positive integer.');
    err.status = 400;
    throw err;
  }

  const deleteRes = await query(
    `DELETE FROM wishlist_items
     WHERE user_id = $1 AND product_id = $2
     RETURNING id;`,
    [userId, prodIdNum]
  );

  if (deleteRes.rows.length === 0) {
    const err = new Error('Product was not found in your wishlist.');
    err.status = 404;
    throw err;
  }

  return prodIdNum;
}

module.exports = {
  getUserWishlist,
  addToWishlist,
  removeFromWishlist,
};
