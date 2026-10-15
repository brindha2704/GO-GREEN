const adminService = require('../services/adminService');

/**
 * GET /api/admin/stats
 */
async function getDashboardStats(req, res, next) {
  try {
    const stats = await adminService.getDashboardStats();
    res.status(200).json({
      success: true,
      stats,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/orders
 */
async function getAllOrders(req, res, next) {
  try {
    const { limit, page } = req.query;
    const result = await adminService.getAllOrders({ limit, page });
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/orders/:id/status
 */
async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const orderId = parseInt(id, 10);
    if (isNaN(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid order ID.',
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required.',
      });
    }

    const updated = await adminService.updateOrderStatus(orderId, status);
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: `Order with ID ${orderId} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}.`,
      order: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardStats,
  getAllOrders,
  updateOrderStatus,
};
