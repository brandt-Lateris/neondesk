// =============================================================
// NeonDesk -- Session Service (PostgreSQL)
// =============================================================

const { query } = require('../config/db');

/**
 * Create a new guest session with 2-hour TTL.
 * @returns {Promise<{id: string, createdAt: string, expiresAt: string}>}
 */
async function createSession() {
  const result = await query(
    `INSERT INTO guest_sessions (id, created_at, expires_at)
     VALUES (gen_random_uuid(), NOW(), NOW() + INTERVAL '2 hours')
     RETURNING id, created_at AS "createdAt", expires_at AS "expiresAt"`
  );
  return result.rows[0];
}

/**
 * Get a session by ID with computed isExpired.
 * @param {string} id - UUID session ID
 * @returns {Promise<object|null>}
 */
async function getSession(id) {
  const result = await query(
    `SELECT id, created_at AS "createdAt", expires_at AS "expiresAt",
            (expires_at < NOW()) AS "isExpired"
     FROM guest_sessions
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Delete a session by ID.
 * Due to CASCADE constraints, this also deletes all bookings, booking_addons, and promo_usage.
 * @param {string} id - UUID session ID
 * @returns {Promise<boolean>} true if a session was deleted
 */
async function deleteSession(id) {
  const result = await query(
    'DELETE FROM guest_sessions WHERE id = $1',
    [id]
  );
  return result.rowCount > 0;
}

module.exports = {
  createSession,
  getSession,
  deleteSession,
};
