// =============================================================
// NeonDesk -- Session Middleware
// =============================================================

/**
 * Extracts the session ID from the X-Session-ID header
 * and attaches it to req.sessionId.
 *
 * This is a non-blocking middleware -- it does not reject requests
 * without a session ID. Individual routes can check req.sessionId
 * and respond accordingly.
 */
function sessionMiddleware(req, _res, next) {
  const sessionId = req.headers['x-session-id'] || null;
  req.sessionId = sessionId;
  next();
}

module.exports = { sessionMiddleware };
