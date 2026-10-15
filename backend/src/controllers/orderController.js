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

/**
 * GET /api/orders/admin/all
 * Get all customer orders (admin only).
 */
async function getAllOrders(req, res, next) {
  try {
    const orders = await orderService.getAllOrders();

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/orders/admin/:id/status
 * Update an order's status (admin only).
 */
async function updateOrderStatus(req, res, next) {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body || {};

    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID.',
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Order status is required.',
      });
    }

    const order = await orderService.updateOrderStatus(orderId, status);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully.',
      order,
    });
  } catch (err) {
    next(err);
  }
}


module.exports = {
  createOrder,
  getOrders,
  getAllOrders,
  updateOrderStatus,
};
