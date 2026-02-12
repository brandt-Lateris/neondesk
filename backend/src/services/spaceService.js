// =============================================================
// NeonDesk -- Space Service (PostgreSQL)
// =============================================================

const { query } = require('../config/db');

/**
 * Helper: aggregate amenities from rows returned by a JOIN query.
 * Expects rows with amenity_id, amenity_name, amenity_icon alongside space fields.
 */
function aggregateSpacesWithAmenities(rows) {
  const spaceMap = new Map();

  for (const row of rows) {
    if (!spaceMap.has(row.id)) {
      spaceMap.set(row.id, {
        id: row.id,
        name: row.name,
        floor: {
          id: row.floor_id,
          name: row.floor_name,
          floorNumber: row.floor_number,
        },
        spaceType: {
          id: row.space_type_id,
          name: row.space_type_name,
          icon: row.space_type_icon,
        },
        capacity: row.capacity,
        hourlyRate: parseFloat(row.hourly_rate).toFixed(2),
        isAvailable: row.is_available,
        shape: row.shape,
        positionX: row.position_x,
        positionY: row.position_y,
        width: row.width,
        height: row.height,
        currentStatus: row.current_status || 'available',
        amenities: [],
      });
    }
    if (row.amenity_id) {
      spaceMap.get(row.id).amenities.push({
        id: row.amenity_id,
        name: row.amenity_name,
        icon: row.amenity_icon,
      });
    }
  }

  return Array.from(spaceMap.values());
}

/**
 * Get all spaces with optional filtering, searching, and sorting.
 */
async function getSpaces(filters = {}) {
  const { search, type, floor, amenities, available_now, sort } = filters;

  // Build a base query that fetches spaces with their amenities, type, floor,
  // and a computed current_status based on active bookings.
  // current_status logic:
  //   - 'maintenance' if is_available = false
  //   - 'occupied' if there's an active booking (checked_in/in_progress) NOW
  //   - 'upcoming' if there's a confirmed booking starting within 2 hours
  //   - 'available' otherwise
  const conditions = [];
  const params = [];
  let paramIdx = 0;

  // Subquery for current status
  const statusSubquery = `
    CASE
      WHEN s.is_available = FALSE THEN 'maintenance'
      WHEN EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.space_id = s.id
          AND b.status IN ('checked_in', 'in_progress')
          AND b.start_time <= NOW()
          AND b.end_time > NOW()
      ) THEN 'occupied'
      WHEN EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.space_id = s.id
          AND b.status = 'confirmed'
          AND b.start_time > NOW()
          AND b.start_time <= NOW() + INTERVAL '2 hours'
      ) THEN 'upcoming'
      ELSE 'available'
    END
  `;

  // Search filter
  if (search) {
    paramIdx++;
    const searchParam = `%${search.toLowerCase()}%`;
    params.push(searchParam);
    conditions.push(`(
      LOWER(s.name) LIKE $${paramIdx}
      OR LOWER(st.name) LIKE $${paramIdx}
      OR EXISTS (
        SELECT 1 FROM space_amenities sa2
        JOIN amenities a2 ON a2.id = sa2.amenity_id
        WHERE sa2.space_id = s.id AND LOWER(a2.name) LIKE $${paramIdx}
      )
    )`);
  }

  // Type filter (comma-separated type IDs)
  if (type) {
    const typeIds = type.split(',').map(Number).filter(n => !isNaN(n) && n > 0);
    if (typeIds.length > 0) {
      paramIdx++;
      params.push(typeIds);
      conditions.push(`s.space_type_id = ANY($${paramIdx})`);
    }
  }

  // Floor filter (comma-separated floor IDs)
  if (floor) {
    const floorIds = floor.split(',').map(Number).filter(n => !isNaN(n) && n > 0);
    if (floorIds.length > 0) {
      paramIdx++;
      params.push(floorIds);
      conditions.push(`s.floor_id = ANY($${paramIdx})`);
    }
  }

  // Amenity filter (comma-separated amenity IDs, OR logic)
  if (amenities) {
    const amenityIds = amenities.split(',').map(Number).filter(n => !isNaN(n) && n > 0);
    if (amenityIds.length > 0) {
      paramIdx++;
      params.push(amenityIds);
      conditions.push(`EXISTS (
        SELECT 1 FROM space_amenities sa3
        WHERE sa3.space_id = s.id AND sa3.amenity_id = ANY($${paramIdx})
      )`);
    }
  }

  // Available now filter
  if (available_now === 'true' || available_now === '1') {
    conditions.push(`s.is_available = TRUE`);
    conditions.push(`NOT EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.space_id = s.id
        AND b.status IN ('checked_in', 'in_progress')
        AND b.start_time <= NOW()
        AND b.end_time > NOW()
    )`);
  }

  const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

  // Sorting
  let orderClause;
  switch (sort) {
    case 'price_asc':
      orderClause = 'ORDER BY s.hourly_rate ASC, s.name ASC';
      break;
    case 'price_desc':
      orderClause = 'ORDER BY s.hourly_rate DESC, s.name ASC';
      break;
    case 'capacity':
      orderClause = 'ORDER BY s.capacity ASC, s.name ASC';
      break;
    case 'name':
    default:
      orderClause = 'ORDER BY s.name ASC';
      break;
  }

  const sql = `
    SELECT
      s.id, s.name, s.capacity, s.hourly_rate, s.is_available, s.shape,
      s.position_x, s.position_y, s.width, s.height,
      s.floor_id, f.name AS floor_name, f.floor_number,
      s.space_type_id, st.name AS space_type_name, st.icon AS space_type_icon,
      a.id AS amenity_id, a.name AS amenity_name, a.icon AS amenity_icon,
      ${statusSubquery} AS current_status
    FROM spaces s
    JOIN floors f ON f.id = s.floor_id
    JOIN space_types st ON st.id = s.space_type_id
    LEFT JOIN space_amenities sa ON sa.space_id = s.id
    LEFT JOIN amenities a ON a.id = sa.amenity_id
    ${whereClause}
    ${orderClause}, a.id ASC
  `;

  const result = await query(sql, params);
  const spaces = aggregateSpacesWithAmenities(result.rows);

  // Strip position data from list view
  return spaces.map(({ positionX, positionY, width, height, ...rest }) => rest);
}

/**
 * Get a single space by ID with full details including position data.
 */
async function getSpaceById(id) {
  const statusSubquery = `
    CASE
      WHEN s.is_available = FALSE THEN 'maintenance'
      WHEN EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.space_id = s.id
          AND b.status IN ('checked_in', 'in_progress')
          AND b.start_time <= NOW()
          AND b.end_time > NOW()
      ) THEN 'occupied'
      WHEN EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.space_id = s.id
          AND b.status = 'confirmed'
          AND b.start_time > NOW()
          AND b.start_time <= NOW() + INTERVAL '2 hours'
      ) THEN 'upcoming'
      ELSE 'available'
    END
  `;

  const sql = `
    SELECT
      s.id, s.name, s.capacity, s.hourly_rate, s.is_available, s.shape,
      s.position_x, s.position_y, s.width, s.height,
      s.floor_id, f.name AS floor_name, f.floor_number,
      s.space_type_id, st.name AS space_type_name, st.icon AS space_type_icon,
      a.id AS amenity_id, a.name AS amenity_name, a.icon AS amenity_icon,
      ${statusSubquery} AS current_status
    FROM spaces s
    JOIN floors f ON f.id = s.floor_id
    JOIN space_types st ON st.id = s.space_type_id
    LEFT JOIN space_amenities sa ON sa.space_id = s.id
    LEFT JOIN amenities a ON a.id = sa.amenity_id
    WHERE s.id = $1
    ORDER BY a.id ASC
  `;

  const result = await query(sql, [id]);
  if (result.rows.length === 0) return null;

  const spaces = aggregateSpacesWithAmenities(result.rows);
  return spaces[0] || null;
}

/**
 * Get availability for a space on a given date.
 * Returns booked time blocks and computed available slots.
 */
async function getSpaceAvailability(spaceId, date) {
  const sql = `
    SELECT id, start_time, end_time, status
    FROM bookings
    WHERE space_id = $1
      AND booking_date = $2
      AND status NOT IN ('cancelled', 'no_show')
    ORDER BY start_time ASC
  `;

  const result = await query(sql, [spaceId, date]);

  const bookings = result.rows.map(row => ({
    id: row.id,
    startTime: row.start_time.toISOString(),
    endTime: row.end_time.toISOString(),
    status: row.status,
  }));

  // Compute available slots from 06:00 to 22:00.
  // NOTE: All times are treated as UTC. The booking flow creates timestamps as
  // `${date}T${time}:00Z`, so user-selected times (e.g., 10:00) become 10:00 UTC.
  // The frontend (TimelineView) also uses getUTCHours() for display consistency.
  const dayStart = `${date}T06:00:00.000Z`;
  const dayEnd = `${date}T22:00:00.000Z`;
  const availableSlots = [];

  let cursor = dayStart;
  for (const booking of bookings) {
    if (cursor < booking.startTime) {
      availableSlots.push({ startTime: cursor, endTime: booking.startTime });
    }
    if (booking.endTime > cursor) {
      cursor = booking.endTime;
    }
  }
  if (cursor < dayEnd) {
    availableSlots.push({ startTime: cursor, endTime: dayEnd });
  }

  return {
    spaceId,
    date,
    operatingHours: { start: '06:00', end: '22:00' },
    bookings,
    availableSlots,
  };
}

/**
 * Get 7-day availability summary for a space starting from a given date.
 */
async function getSpaceWeekAvailability(spaceId, startDate) {
  const sql = `
    SELECT booking_date, start_time, end_time
    FROM bookings
    WHERE space_id = $1
      AND booking_date >= $2::date
      AND booking_date < ($2::date + INTERVAL '7 days')
      AND status NOT IN ('cancelled', 'no_show')
    ORDER BY booking_date, start_time
  `;

  const result = await query(sql, [spaceId, startDate]);

  // Group bookings by date
  const bookingsByDate = {};
  for (const row of result.rows) {
    const dateStr = row.booking_date.toISOString().split('T')[0];
    if (!bookingsByDate[dateStr]) bookingsByDate[dateStr] = [];
    bookingsByDate[dateStr].push({
      startTime: row.start_time.toISOString(),
      endTime: row.end_time.toISOString(),
    });
  }

  const days = [];
  const start = new Date(startDate + 'T00:00:00Z');
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dayBookings = bookingsByDate[dateStr] || [];

    // Calculate booked hours
    let bookedHours = 0;
    for (const b of dayBookings) {
      const ms = new Date(b.endTime) - new Date(b.startTime);
      bookedHours += ms / (1000 * 60 * 60);
    }

    days.push({
      date: dateStr,
      bookingCount: dayBookings.length,
      bookedHours: Math.round(bookedHours * 100) / 100,
      availableHours: Math.round((16 - bookedHours) * 100) / 100,
      bookings: dayBookings,
    });
  }

  const endDate = new Date(start);
  endDate.setDate(endDate.getDate() + 6);

  return {
    spaceId,
    startDate,
    endDate: endDate.toISOString().split('T')[0],
    days,
  };
}

/**
 * Get all floors with space counts.
 */
async function getFloors() {
  const sql = `
    SELECT f.id, f.name, f.floor_number AS "floorNumber", f.description,
           COUNT(s.id)::int AS "spaceCount"
    FROM floors f
    LEFT JOIN spaces s ON s.floor_id = f.id
    GROUP BY f.id
    ORDER BY f.floor_number ASC
  `;

  const result = await query(sql);
  return result.rows;
}

/**
 * Get floor map data -- spaces on a floor with current booking status and positions.
 */
async function getFloorMap(floorId) {
  // First get the floor
  const floorResult = await query(
    'SELECT id, name, floor_number FROM floors WHERE id = $1',
    [floorId]
  );
  if (floorResult.rows.length === 0) return null;
  const floor = floorResult.rows[0];

  // Get spaces for this floor with current status and next available time
  const sql = `
    SELECT
      s.id, s.name, s.capacity, s.hourly_rate, s.is_available, s.shape,
      s.position_x, s.position_y, s.width, s.height,
      st.id AS space_type_id, st.name AS space_type_name, st.icon AS space_type_icon,
      CASE
        WHEN s.is_available = FALSE THEN 'maintenance'
        WHEN EXISTS (
          SELECT 1 FROM bookings b
          WHERE b.space_id = s.id
            AND b.status IN ('checked_in', 'in_progress')
            AND b.start_time <= NOW()
            AND b.end_time > NOW()
        ) THEN 'occupied'
        WHEN EXISTS (
          SELECT 1 FROM bookings b
          WHERE b.space_id = s.id
            AND b.status = 'confirmed'
            AND b.start_time > NOW()
            AND b.start_time <= NOW() + INTERVAL '2 hours'
        ) THEN 'upcoming'
        ELSE 'available'
      END AS current_status,
      (
        SELECT b.end_time
        FROM bookings b
        WHERE b.space_id = s.id
          AND b.status IN ('checked_in', 'in_progress')
          AND b.start_time <= NOW()
          AND b.end_time > NOW()
        ORDER BY b.end_time ASC
        LIMIT 1
      ) AS next_available
    FROM spaces s
    JOIN space_types st ON st.id = s.space_type_id
    WHERE s.floor_id = $1
    ORDER BY s.id ASC
  `;

  const result = await query(sql, [floorId]);

  const spaces = result.rows.map(row => ({
    id: row.id,
    name: row.name,
    spaceType: {
      id: row.space_type_id,
      name: row.space_type_name,
      icon: row.space_type_icon,
    },
    capacity: row.capacity,
    hourlyRate: parseFloat(row.hourly_rate).toFixed(2),
    positionX: row.position_x,
    positionY: row.position_y,
    width: row.width,
    height: row.height,
    shape: row.shape,
    currentStatus: row.current_status,
    nextAvailable: row.next_available ? row.next_available.toISOString() : null,
  }));

  return {
    floor: {
      id: floor.id,
      name: floor.name,
      floorNumber: floor.floor_number,
    },
    spaces,
  };
}

module.exports = {
  getSpaces,
  getSpaceById,
  getSpaceAvailability,
  getSpaceWeekAvailability,
  getFloors,
  getFloorMap,
};
