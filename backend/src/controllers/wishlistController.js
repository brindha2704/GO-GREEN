const wishlistService = require('../services/wishlistService');

/**
 * GET /api/wishlist
 */
async function getWishlist(req, res, next) {
  try {
    const items = await wishlistService.getUserWishlist(req.user.id);
    res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/wishlist
 */
async function addToWishlist(req, res, next) {
  try {
    const { productId } = req.body || {};
    const addedId = await wishlistService.addToWishlist(req.user.id, productId);
    res.status(201).json({
      success: true,
      message: 'Product added to wishlist successfully.',
      productId: addedId,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/wishlist/:productId
 */
async function removeFromWishlist(req, res, next) {
  try {
    const removedId = await wishlistService.removeFromWishlist(req.user.id, req.params.productId);
    res.status(200).json({
      success: true,
      message: 'Product removed from wishlist successfully.',
      productId: removedId,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
