/**
 * Administrator Authorization Middleware
 * Must be mounted AFTER authMiddleware so req.user is populated.
 * Verifies that the authenticated user has administrative privileges.
 */
function adminMiddleware(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required prior to administrator authorization.',
    });
  }

  const role = req.user.role || '';
  const isAdmin = role.toLowerCase() === 'admin' || req.user.isAdmin === true;

  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Access denied: Administrator privileges required.',
    });
  }

  next();
}

module.exports = adminMiddleware;
