const authService = require('../services/authService');

/**
 * POST /api/auth/demo-token
 * Body: { role?: 'customer' | 'admin' }
 */
async function generateDemoToken(req, res, next) {
  try {
    const role = (req.body && req.body.role) || 'customer';
    const result = await authService.generateDemoToken(role);
    res.status(200).json({
      success: true,
      message: `${role === 'admin' ? 'Administrator' : 'Customer'} demo authentication token generated successfully.`,
      token: result.token,
      user: result.user,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/admin-token
 * Issues a valid JWT token with admin role
 */
async function generateAdminToken(req, res, next) {
  try {
    const result = await authService.generateDemoToken('admin');
    res.status(200).json({
      success: true,
      message: 'Administrator authentication token generated successfully.',
      token: result.token,
      user: result.user,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me (Protected)
 */
async function getCurrentUser(req, res, next) {
  try {
    const user = await authService.getUserProfile(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  generateDemoToken,
  generateAdminToken,
  getCurrentUser,
};
