const orderService = require('../services/orderService');

/**
 * POST /api/orders
 */
async function createOrder(req, res, next) {
  try {
    const order = await orderService.createOrder(req.user.id, req.body || {});
    res.status(201).json({
      success: true,
      message: 'Order created successfully.',
      order,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/orders
 */
async function getOrders(req, res, next) {
  try {
    const orders = await orderService.getUserOrders(req.user.id);
    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createOrder,
  getOrders,
};
