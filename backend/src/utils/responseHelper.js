/**
 * Standard API Response Helpers
 */
function sendSuccess(res, data = {}, status = 200) {
  return res.status(status).json({
    success: true,
    ...data,
  });
}

function sendError(res, message = 'An error occurred', status = 400) {
  return res.status(status).json({
    success: false,
    error: message,
  });
}

module.exports = {
  sendSuccess,
  sendError,
};
