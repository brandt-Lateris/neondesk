// =============================================================
// NeonDesk -- Analytics Service (PostgreSQL)
// =============================================================

const { query } = require('../config/db');

/**
 * Get current occupancy percentage.
 * (spaces with active bookings now / total available spaces) * 100
 */
async function getCurrentOccupancy() {
  const result = await query(`
    SELECT
      (SELECT COUNT(DISTINCT b.space_id)::float
       FROM bookings b
       WHERE b.status IN ('checked_in', 'in_progress')
         AND b.start_time <= NOW()
         AND b.end_time > NOW()
      ) AS occupied,
      (SELECT COUNT(*)::float FROM spaces WHERE is_available = TRUE) AS total
  `);

  const { occupied, total } = result.rows[0];
  if (total === 0) return 0;
  return Math.round((occupied / total) * 10000) / 100; // 2 decimal places
}

/**
 * Get booking counts per day for the last N days.
 */
async function getBookingsByDay(days = 7) {
  const today = new Date().toISOString().split('T')[0];
  const result = await query(`
    SELECT
      d.date::date AS date,
      COALESCE(COUNT(b.id), 0)::int AS count
    FROM generate_series(
      $2::date - ($1 - 1) * INTERVAL '1 day',
      $2::date,
      '1 day'
    ) AS d(date)
    LEFT JOIN bookings b
      ON b.booking_date = d.date::date
      AND b.status != 'cancelled'
    GROUP BY d.date
    ORDER BY d.date ASC
  `, [days, today]);

  return result.rows.map(row => ({
    date: row.date.toISOString().split('T')[0],
    count: row.count,
  }));
}

/**
 * Get revenue per day for the last N days.
 */
async function getRevenueByDay(days = 7) {
  const today = new Date().toISOString().split('T')[0];
  const result = await query(`
    SELECT
      d.date::date AS date,
      COALESCE(SUM(b.total_price), 0) AS revenue
    FROM generate_series(
      $2::date - ($1 - 1) * INTERVAL '1 day',
      $2::date,
      '1 day'
    ) AS d(date)
    LEFT JOIN bookings b
      ON b.booking_date = d.date::date
      AND b.status != 'cancelled'
    GROUP BY d.date
    ORDER BY d.date ASC
  `, [days, today]);

  return result.rows.map(row => ({
    date: row.date.toISOString().split('T')[0],
    revenue: parseFloat(row.revenue).toFixed(2),
  }));
}

/**
 * Get top N most-booked spaces.
 */
async function getPopularSpaces(limit = 10) {
  const result = await query(`
    SELECT
      s.id AS "spaceId",
      s.name AS "spaceName",
      COUNT(b.id)::int AS "bookingCount"
    FROM spaces s
    LEFT JOIN bookings b
      ON b.space_id = s.id
      AND b.status != 'cancelled'
    GROUP BY s.id, s.name
    HAVING COUNT(b.id) > 0
    ORDER BY "bookingCount" DESC, s.name ASC
    LIMIT $1
  `, [limit]);

  return result.rows;
}

/**
 * Get peak hours heatmap data: booking count by hour (6-21) and day-of-week (0-6).
 */
async function getPeakHours() {
  const result = await query(`
    SELECT
      EXTRACT(DOW FROM b.start_time)::int AS day_of_week,
      EXTRACT(HOUR FROM b.start_time)::int AS hour,
      COUNT(*)::int AS count
    FROM bookings b
    WHERE b.status != 'cancelled'
      AND EXTRACT(HOUR FROM b.start_time) >= 6
      AND EXTRACT(HOUR FROM b.start_time) <= 21
    GROUP BY day_of_week, hour
    ORDER BY day_of_week, hour
  `);

  // Build full 7x16 matrix with zeros for missing entries
  const heatmap = [];
  const countMap = {};
  for (const row of result.rows) {
    countMap[`${row.day_of_week}-${row.hour}`] = row.count;
  }

  for (let day = 0; day < 7; day++) {
    for (let hour = 6; hour <= 21; hour++) {
      heatmap.push({
        dayOfWeek: day,
        hour,
        count: countMap[`${day}-${hour}`] || 0,
      });
    }
  }

  return heatmap;
}

/**
 * Get floor comparison statistics.
 */
async function getFloorComparison() {
  const result = await query(`
    SELECT
      f.id AS "floorId",
      f.name AS "floorName",
      COUNT(DISTINCT CASE
        WHEN b_active.id IS NOT NULL THEN b_active.space_id
      END)::float / NULLIF(COUNT(DISTINCT s.id), 0)::float * 100 AS occupancy_pct,
      COALESCE(SUM(CASE WHEN b.status != 'cancelled' THEN b.total_price ELSE 0 END), 0) AS total_revenue,
      COUNT(CASE WHEN b.status != 'cancelled' THEN b.id END)::int AS total_bookings,
      COALESCE(AVG(CASE WHEN b.status != 'cancelled' THEN b.duration_hours END), 0) AS avg_duration
    FROM floors f
    LEFT JOIN spaces s ON s.floor_id = f.id AND s.is_available = TRUE
    LEFT JOIN bookings b ON b.space_id = s.id
    LEFT JOIN bookings b_active
      ON b_active.space_id = s.id
      AND b_active.status IN ('checked_in', 'in_progress')
      AND b_active.start_time <= NOW()
      AND b_active.end_time > NOW()
    GROUP BY f.id, f.name
    ORDER BY f.id
  `);

  return result.rows.map(row => ({
    floorId: row.floorId,
    floorName: row.floorName,
    occupancyPct: Math.round((row.occupancy_pct || 0) * 100) / 100,
    totalRevenue: parseFloat(row.total_revenue).toFixed(2),
    totalBookings: row.total_bookings,
    avgDurationHours: Math.round(parseFloat(row.avg_duration || 0) * 100) / 100,
  }));
}

/**
 * Get booking distribution by space type.
 */
async function getSpaceTypeBreakdown() {
  const result = await query(`
    WITH type_counts AS (
      SELECT
        st.name AS space_type,
        COUNT(b.id)::int AS count
      FROM space_types st
      LEFT JOIN spaces s ON s.space_type_id = st.id
      LEFT JOIN bookings b ON b.space_id = s.id AND b.status != 'cancelled'
      GROUP BY st.name
    ),
    total AS (
      SELECT NULLIF(SUM(count), 0)::float AS total FROM type_counts
    )
    SELECT
      tc.space_type AS "spaceType",
      tc.count,
      ROUND((tc.count::float / COALESCE(t.total, 1) * 100)::numeric, 1) AS percentage
    FROM type_counts tc, total t
    WHERE tc.count > 0
    ORDER BY tc.count DESC
  `);

  return result.rows.map(row => ({
    spaceType: row.spaceType,
    count: row.count,
    percentage: parseFloat(row.percentage),
  }));
}

/**
 * Get quick stats for the admin dashboard.
 */
async function getQuickStats() {
  const today = new Date().toISOString().split('T')[0];
  const result = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM bookings
       WHERE status IN ('checked_in', 'in_progress')
         AND start_time <= NOW() AND end_time > NOW()
      ) AS active_now,

      (SELECT COUNT(*)::int FROM bookings
       WHERE booking_date = $1::date
         AND status != 'cancelled'
      ) AS total_today,

      (SELECT COALESCE(SUM(total_price), 0) FROM bookings
       WHERE booking_date = $1::date
         AND status != 'cancelled'
      ) AS revenue_today,

      (SELECT COUNT(*)::int FROM spaces WHERE is_available = TRUE) AS total_spaces,

      (SELECT COALESCE(AVG(duration_hours), 0) FROM bookings
       WHERE booking_date = $1::date
         AND status != 'cancelled'
      ) AS avg_duration
  `, [today]);

  const row = result.rows[0];
  const totalSpaces = row.total_spaces || 32;
  const occupancyRate = totalSpaces > 0
    ? Math.round((row.active_now / totalSpaces) * 10000) / 100
    : 0;

  return {
    activeBookingsNow: row.active_now,
    totalBookingsToday: row.total_today,
    revenueToday: parseFloat(row.revenue_today).toFixed(2),
    occupancyRate,
    avgDurationHours: Math.round(parseFloat(row.avg_duration) * 100) / 100,
    totalAvailableSpaces: totalSpaces,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Get admin spaces with booking counts.
 */
async function getAdminSpaces() {
  const today = new Date().toISOString().split('T')[0];
  const sql = `
    SELECT
      s.id, s.name, s.capacity, s.hourly_rate, s.is_available,
      st.id AS space_type_id, st.name AS space_type_name,
      f.id AS floor_id, f.name AS floor_name, f.floor_number,
      (SELECT COUNT(*)::int FROM bookings b
       WHERE b.space_id = s.id
         AND b.status IN ('checked_in', 'in_progress')
         AND b.start_time <= NOW()
         AND b.end_time > NOW()
      ) AS active_booking_count,
      (SELECT COUNT(*)::int FROM bookings b
       WHERE b.space_id = s.id
         AND b.booking_date = $1::date
         AND b.status != 'cancelled'
      ) AS today_booking_count
    FROM spaces s
    JOIN space_types st ON st.id = s.space_type_id
    JOIN floors f ON f.id = s.floor_id
    ORDER BY s.id ASC
  `;

  const spacesResult = await query(sql, [today]);

  // Get all amenities for all spaces in one query
  const amenitiesResult = await query(`
    SELECT sa.space_id, a.id, a.name, a.icon
    FROM space_amenities sa
    JOIN amenities a ON a.id = sa.amenity_id
    ORDER BY sa.space_id, a.id
  `);

  const amenitiesMap = {};
  for (const a of amenitiesResult.rows) {
    if (!amenitiesMap[a.space_id]) amenitiesMap[a.space_id] = [];
    amenitiesMap[a.space_id].push({ id: a.id, name: a.name, icon: a.icon });
  }

  return spacesResult.rows.map(row => ({
    id: row.id,
    name: row.name,
    spaceType: { id: row.space_type_id, name: row.space_type_name },
    floor: { id: row.floor_id, name: row.floor_name, floorNumber: row.floor_number },
    capacity: row.capacity,
    hourlyRate: parseFloat(row.hourly_rate).toFixed(2),
    isAvailable: row.is_available,
    amenities: amenitiesMap[row.id] || [],
    activeBookingCount: row.active_booking_count,
    todayBookingCount: row.today_booking_count,
  }));
}

/**
 * Update a space's details (admin).
 */
async function updateSpace(spaceId, updates) {
  // First check if space exists
  const existing = await query('SELECT id FROM spaces WHERE id = $1', [spaceId]);
  if (existing.rows.length === 0) return null;

  const setClauses = [];
  const params = [];
  let paramIdx = 0;

  if (updates.name !== undefined) {
    paramIdx++;
    setClauses.push(`name = $${paramIdx}`);
    params.push(updates.name);
  }
  if (updates.hourlyRate !== undefined) {
    paramIdx++;
    setClauses.push(`hourly_rate = $${paramIdx}`);
    params.push(updates.hourlyRate);
  }
  if (updates.capacity !== undefined) {
    paramIdx++;
    setClauses.push(`capacity = $${paramIdx}`);
    params.push(updates.capacity);
  }
  if (updates.isAvailable !== undefined) {
    paramIdx++;
    setClauses.push(`is_available = $${paramIdx}`);
    params.push(updates.isAvailable);
  }

  if (setClauses.length > 0) {
    paramIdx++;
    params.push(spaceId);
    await query(
      `UPDATE spaces SET ${setClauses.join(', ')} WHERE id = $${paramIdx}`,
      params
    );
  }

  // Update amenities if provided
  if (updates.amenityIds !== undefined) {
    await query('DELETE FROM space_amenities WHERE space_id = $1', [spaceId]);
    for (const amenityId of updates.amenityIds) {
      await query(
        'INSERT INTO space_amenities (space_id, amenity_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [spaceId, amenityId]
      );
    }
  }

  // Fetch updated space with amenities
  const updatedResult = await query(
    `SELECT s.id, s.name, s.hourly_rate, s.capacity, s.is_available, s.updated_at
     FROM spaces s WHERE s.id = $1`,
    [spaceId]
  );
  const space = updatedResult.rows[0];

  const amenitiesResult = await query(
    `SELECT a.id, a.name FROM space_amenities sa
     JOIN amenities a ON a.id = sa.amenity_id
     WHERE sa.space_id = $1
     ORDER BY a.id`,
    [spaceId]
  );

  return {
    id: space.id,
    name: space.name,
    hourlyRate: parseFloat(space.hourly_rate).toFixed(2),
    capacity: space.capacity,
    isAvailable: space.is_available,
    amenities: amenitiesResult.rows,
    updatedAt: space.updated_at.toISOString(),
  };
}

/**
 * Toggle space availability.
 */
async function toggleSpaceAvailability(spaceId, isAvailable) {
  const result = await query(
    `UPDATE spaces SET is_available = $2 WHERE id = $1
     RETURNING id, name, is_available, updated_at`,
    [spaceId, isAvailable]
  );

  if (result.rows.length === 0) return null;
  const space = result.rows[0];

  return {
    id: space.id,
    name: space.name,
    isAvailable: space.is_available,
    updatedAt: space.updated_at.toISOString(),
  };
}

module.exports = {
  getCurrentOccupancy,
  getBookingsByDay,
  getRevenueByDay,
  getPopularSpaces,
  getPeakHours,
  getFloorComparison,
  getSpaceTypeBreakdown,
  getQuickStats,
  getAdminSpaces,
  updateSpace,
  toggleSpaceAvailability,
};
