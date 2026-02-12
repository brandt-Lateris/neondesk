// =============================================================
// NeonDesk -- Global Error Handler Middleware
// =============================================================

/**
 * Global error handling middleware.
 * Catches all errors thrown or passed via next(err) and returns
 * a consistent JSON error response.
 */
function errorHandler(err, req, res, _next) {
  // Log the error in development
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
    if (err.stack) {
      console.error(err.stack);
    }
  }

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;

  // Build error response
  const errorResponse = {
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'An unexpected error occurred',
    },
  };

  // Include details if present (e.g., validation errors)
  if (err.details) {
    errorResponse.error.details = err.details;
  }

  // In development, include stack trace
  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    errorResponse.error.stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
}

/**
 * Create an application error with a status code and error code.
 * @param {number} statusCode - HTTP status code
 * @param {string} code - Machine-readable error code
 * @param {string} message - Human-readable error message
 * @param {object} [details] - Additional error details
 * @returns {Error}
 */
function createError(statusCode, code, message, details) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  if (details) err.details = details;
  return err;
}

module.exports = { errorHandler, createError };
