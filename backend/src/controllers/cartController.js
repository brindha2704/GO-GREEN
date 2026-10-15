const cartService = require('../services/cartService');

/**
 * GET /api/cart
 */
async function getCart(req, res, next) {
  try {
    const result = await cartService.getUserCart(req.user.id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/cart
 */
async function addToCart(req, res, next) {
  try {
    const item = await cartService.addToCart(req.user.id, req.body || {});
    res.status(201).json({
      success: true,
      message: 'Product added to cart successfully.',
      item,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/cart/:id
 */
async function updateCartItem(req, res, next) {
  try {
    const item = await cartService.updateCartItem(req.user.id, req.params.id, req.body || {});
    res.status(200).json({
      success: true,
      message: 'Cart item updated successfully.',
      item,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/cart/:id
 */
async function removeCartItem(req, res, next) {
  try {
    const removedId = await cartService.removeCartItem(req.user.id, req.params.id);
    res.status(200).json({
      success: true,
      message: 'Cart item removed successfully.',
      removedId,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
};
