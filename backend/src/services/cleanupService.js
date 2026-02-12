// =============================================================
// NeonDesk -- Cleanup Service (Session Expiry + Cron Job)
// =============================================================

const cron = require('node-cron');
const { query } = require('../config/db');

let cronJob = null;

/**
 * Clean up expired guest sessions.
 * Due to ON DELETE CASCADE, deleting a guest_session also deletes:
 *   - bookings (which cascades to booking_addons and promo_usage)
 *
 * The demo session (with extended TTL) is handled by its own expires_at value
 * (set to 24 hours from seeding), so it won't be cleaned up prematurely.
 */
async function cleanupExpiredSessions() {
  const startTime = Date.now();
  console.log('[Cleanup] Starting expired session cleanup...');

  try {
    // First, count what we're about to delete for logging
    const countResult = await query(
      `SELECT
        (SELECT COUNT(*) FROM guest_sessions WHERE expires_at < NOW()) AS sessions,
        (SELECT COUNT(*) FROM bookings b
         JOIN guest_sessions gs ON gs.id = b.guest_session_id
         WHERE gs.expires_at < NOW()) AS bookings`
    );

    const { sessions: sessionCount, bookings: bookingCount } = countResult.rows[0];

    if (parseInt(sessionCount) === 0) {
      console.log('[Cleanup] No expired sessions found. Skipping.');
      return { sessionsDeleted: 0, bookingsRemoved: 0, duration: Date.now() - startTime };
    }

    // Delete expired sessions (CASCADE handles bookings -> booking_addons -> promo_usage)
    const deleteResult = await query(
      'DELETE FROM guest_sessions WHERE expires_at < NOW()'
    );

    const sessionsDeleted = deleteResult.rowCount;
    const duration = Date.now() - startTime;

    console.log(
      `[Cleanup] Completed in ${duration}ms: ${sessionsDeleted} sessions deleted, ` +
      `~${bookingCount} bookings removed (cascade).`
    );

    return {
      sessionsDeleted,
      bookingsRemoved: parseInt(bookingCount),
      duration,
    };
  } catch (err) {
    console.error('[Cleanup] Error during cleanup:', err.message);
    throw err;
  }
}

/**
 * Start the cleanup cron job.
 * Runs every 15 minutes by default (configurable via CLEANUP_INTERVAL_MINUTES env var).
 */
function startCleanupJob() {
  const intervalMinutes = parseInt(process.env.CLEANUP_INTERVAL_MINUTES, 10) || 15;
  const cronExpression = `*/${intervalMinutes} * * * *`;

  console.log(`[Cleanup] Scheduling cleanup job every ${intervalMinutes} minutes (cron: ${cronExpression})`);

  cronJob = cron.schedule(cronExpression, async () => {
    try {
      await cleanupExpiredSessions();
    } catch (err) {
      console.error('[Cleanup] Cron job error:', err.message);
    }
  });

  cronJob.start();
  return cronJob;
}

/**
 * Stop the cleanup cron job.
 */
function stopCleanupJob() {
  if (cronJob) {
    cronJob.stop();
    cronJob = null;
    console.log('[Cleanup] Cron job stopped.');
  }
}

module.exports = {
  cleanupExpiredSessions,
  startCleanupJob,
  stopCleanupJob,
};
