// =============================================================
// NeonDesk -- Booking Service (PostgreSQL)
// =============================================================

const { query, withTransaction } = require('../config/db');

/**
 * Generate a booking reference: ND-YYYYMMDD-NNNN
 * Uses the count of existing bookings for that date to determine sequence.
 */
async function generateBookingRef(client, bookingDate) {
  const dateStr = bookingDate.replace(/-/g, '');
  const result = await client.query(
    'SELECT COUNT(*)::int AS cnt FROM bookings WHERE booking_date = $1',
    [bookingDate]
  );
  const seq = (result.rows[0].cnt || 0) + 1;
  return `ND-${dateStr}-${String(seq).padStart(4, '0')}`;
}

/**
 * Check for time slot conflicts.
 * Uses FOR UPDATE to lock conflicting rows and prevent race conditions.
 * Returns the count of conflicting bookings.
 */
async function checkConflicts(client, spaceId, bookingDate, startTime, endTime) {
  const result = await client.query(
    `SELECT id FROM bookings
     WHERE space_id = $1
       AND booking_date = $2
       AND status NOT IN ('cancelled', 'no_show')
       AND start_time < $4
       AND end_time > $3
     FOR UPDATE`,
    [spaceId, bookingDate, startTime, endTime]
  );
  return result.rows.length;
}

/**
 * Format a booking row into the API response shape.
 */
function formatBooking(row) {
  return {
    id: row.id,
    bookingRef: row.booking_ref,
    space: {
      id: row.space_id,
      name: row.space_name,
      spaceType: row.space_type_name,
      floor: row.floor_name,
      floorNumber: row.floor_number,
    },
    date: row.booking_date instanceof Date
      ? row.booking_date.toISOString().split('T')[0]
      : row.booking_date,
    startTime: row.start_time instanceof Date ? row.start_time.toISOString() : row.start_time,
    endTime: row.end_time instanceof Date ? row.end_time.toISOString() : row.end_time,
    durationHours: parseFloat(row.duration_hours),
    basePrice: parseFloat(row.base_price).toFixed(2),
    addons: row.addons || [],
    addonTotal: parseFloat(row.addon_total).toFixed(2),
    discountAmount: parseFloat(row.discount_amount).toFixed(2),
    promoCode: row.promo_code || null,
    totalPrice: parseFloat(row.total_price).toFixed(2),
    status: row.status,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    guestPhone: row.guest_phone || null,
    guestCompany: row.guest_company || null,
    referralSource: row.referral_source || null,
    specialRequests: row.special_requests || null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

/**
 * Internal helper to get a booking with all its details.
 */
async function getBookingWithDetails(whereClause, params) {
  const sql = `
    SELECT
      b.id, b.booking_ref, b.space_id, b.booking_date,
      b.start_time, b.end_time, b.duration_hours,
      b.base_price, b.addon_total, b.discount_amount, b.total_price,
      b.status, b.guest_name, b.guest_email, b.guest_phone,
      b.guest_company, b.referral_source, b.special_requests,
      b.guest_session_id, b.created_at,
      s.name AS space_name,
      st.name AS space_type_name,
      f.name AS floor_name,
      f.floor_number
    FROM bookings b
    JOIN spaces s ON s.id = b.space_id
    JOIN space_types st ON st.id = s.space_type_id
    JOIN floors f ON f.id = s.floor_id
    ${whereClause}
  `;

  const result = await query(sql, params);
  if (result.rows.length === 0) return null;

  const row = result.rows[0];

  // Get addons for this booking
  const addonsResult = await query(
    `SELECT ba.id, at.id AS addon_type_id, at.name, ba.price
     FROM booking_addons ba
     JOIN addon_types at ON at.id = ba.addon_type_id
     WHERE ba.booking_id = $1`,
    [row.id]
  );

  row.addons = addonsResult.rows.map(a => ({
    id: a.addon_type_id,
    name: a.name,
    price: parseFloat(a.price).toFixed(2),
  }));

  // Get promo code if any
  const promoResult = await query(
    `SELECT pc.code FROM promo_usage pu
     JOIN promo_codes pc ON pc.id = pu.promo_code_id
     WHERE pu.booking_id = $1`,
    [row.id]
  );
  row.promo_code = promoResult.rows.length > 0 ? promoResult.rows[0].code : null;

  return formatBooking(row);
}

/**
 * Create a new booking with full validation, conflict detection, and add-on/promo handling.
 * All done within a transaction.
 */
async function createBooking(data) {
  const {
    spaceId, date, startTime, endTime,
    guestName, guestEmail, guestPhone, guestCompany,
    referralSource, specialRequests, addons, promoCode, sessionId,
  } = data;

  return withTransaction(async (client) => {
    // 1. Get the space details and verify it exists and is available
    const spaceResult = await client.query(
      `SELECT s.id, s.name, s.hourly_rate, s.is_available,
              st.name AS space_type_name,
              f.name AS floor_name, f.floor_number
       FROM spaces s
       JOIN space_types st ON st.id = s.space_type_id
       JOIN floors f ON f.id = s.floor_id
       WHERE s.id = $1`,
      [spaceId]
    );

    if (spaceResult.rows.length === 0) {
      const err = new Error('Space not found');
      err.statusCode = 404;
      err.code = 'SPACE_NOT_FOUND';
      throw err;
    }

    const space = spaceResult.rows[0];

    if (!space.is_available) {
      const err = new Error('This space is currently unavailable');
      err.statusCode = 400;
      err.code = 'SPACE_UNAVAILABLE';
      throw err;
    }

    // 2. Construct full timestamps
    const startTimestamp = `${date}T${startTime}:00Z`;
    const endTimestamp = `${date}T${endTime}:00Z`;

    // 3. Check for time slot conflicts with row-level locking
    const conflictCount = await checkConflicts(
      client, spaceId, date, startTimestamp, endTimestamp
    );

    if (conflictCount > 0) {
      const err = new Error('This time slot is no longer available. Please choose another time.');
      err.statusCode = 409;
      err.code = 'TIME_CONFLICT';
      throw err;
    }

    // 4. Calculate pricing
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const durationHours = (endH * 60 + endM - startH * 60 - startM) / 60;
    const hourlyRate = parseFloat(space.hourly_rate);
    const basePrice = hourlyRate * durationHours;

    // 5. Resolve add-ons
    let addonTotal = 0;
    const resolvedAddons = [];
    if (addons && addons.length > 0) {
      const addonResult = await client.query(
        'SELECT id, name, price FROM addon_types WHERE id = ANY($1)',
        [addons]
      );
      for (const addon of addonResult.rows) {
        resolvedAddons.push({
          id: addon.id,
          name: addon.name,
          price: parseFloat(addon.price).toFixed(2),
        });
        addonTotal += parseFloat(addon.price);
      }
    }

    // 6. Handle promo code
    let discountAmount = 0;
    let promoCodeId = null;
    if (promoCode) {
      const promoResult = await client.query(
        `SELECT id, code, discount_type, discount_value, applicable_space_types
         FROM promo_codes
         WHERE UPPER(code) = UPPER($1) AND is_active = TRUE`,
        [promoCode]
      );

      if (promoResult.rows.length > 0) {
        const promo = promoResult.rows[0];

        // Check applicable space types
        if (promo.applicable_space_types && promo.applicable_space_types.length > 0) {
          if (!promo.applicable_space_types.includes(space.space_type_name)) {
            // Silently skip inapplicable promo during booking creation
            // (validation should have caught this)
          } else {
            promoCodeId = promo.id;
          }
        } else {
          promoCodeId = promo.id;
        }

        if (promoCodeId) {
          // Check if already used in this session
          const usageResult = await client.query(
            `SELECT id FROM promo_usage
             WHERE promo_code_id = $1 AND guest_session_id = $2`,
            [promo.id, sessionId]
          );

          if (usageResult.rows.length > 0) {
            promoCodeId = null; // Already used, skip
          } else {
            if (promo.discount_type === 'percentage') {
              discountAmount = basePrice * (parseFloat(promo.discount_value) / 100);
            } else {
              discountAmount = Math.min(parseFloat(promo.discount_value), basePrice + addonTotal);
            }
          }
        }
      }
    }

    const totalPrice = Math.max(0, basePrice + addonTotal - discountAmount);

    // 7. Generate booking reference
    const bookingRef = await generateBookingRef(client, date);

    // 8. Insert the booking
    const insertResult = await client.query(
      `INSERT INTO bookings (
         booking_ref, guest_session_id, space_id, booking_date,
         start_time, end_time, duration_hours, base_price,
         addon_total, discount_amount, total_price, status,
         guest_name, guest_email, guest_phone, guest_company,
         referral_source, special_requests
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'confirmed', $12, $13, $14, $15, $16, $17)
       RETURNING id, created_at`,
      [
        bookingRef, sessionId, spaceId, date,
        startTimestamp, endTimestamp, durationHours, basePrice,
        addonTotal, discountAmount, totalPrice,
        guestName, guestEmail, guestPhone || null, guestCompany || null,
        referralSource || null, specialRequests || null,
      ]
    );

    const bookingId = insertResult.rows[0].id;
    const createdAt = insertResult.rows[0].created_at;

    // 9. Insert booking add-ons
    for (const addon of resolvedAddons) {
      await client.query(
        'INSERT INTO booking_addons (booking_id, addon_type_id, price) VALUES ($1, $2, $3)',
        [bookingId, addon.id, parseFloat(addon.price)]
      );
    }

    // 10. Record promo usage
    if (promoCodeId && discountAmount > 0) {
      await client.query(
        `INSERT INTO promo_usage (promo_code_id, booking_id, guest_session_id, discount_applied)
         VALUES ($1, $2, $3, $4)`,
        [promoCodeId, bookingId, sessionId, discountAmount]
      );
    }

    // Return the created booking
    return {
      id: bookingId,
      bookingRef,
      space: {
        id: space.id,
        name: space.name,
        spaceType: space.space_type_name,
        floor: space.floor_name,
        floorNumber: space.floor_number,
      },
      date,
      startTime: startTimestamp,
      endTime: endTimestamp,
      durationHours,
      basePrice: basePrice.toFixed(2),
      addons: resolvedAddons,
      addonTotal: addonTotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      promoCode: promoCodeId ? promoCode.toUpperCase() : null,
      totalPrice: totalPrice.toFixed(2),
      status: 'confirmed',
      guestName,
      guestEmail,
      guestPhone: guestPhone || null,
      guestCompany: guestCompany || null,
      referralSource: referralSource || null,
      specialRequests: specialRequests || null,
      createdAt: createdAt.toISOString(),
    };
  });
}

/**
 * Get a booking by ID.
 */
async function getBookingById(id) {
  return getBookingWithDetails('WHERE b.id = $1', [id]);
}

/**
 * Get a booking by reference string.
 */
async function getBookingByReference(ref) {
  return getBookingWithDetails('WHERE b.booking_ref = $1', [ref]);
}

/**
 * Get all bookings for a guest session, ordered by start_time.
 */
async function getSessionBookings(sessionId) {
  const sql = `
    SELECT
      b.id, b.booking_ref, b.space_id, b.booking_date,
      b.start_time, b.end_time, b.duration_hours,
      b.base_price, b.addon_total, b.discount_amount, b.total_price,
      b.status, b.guest_name, b.guest_email, b.guest_phone,
      b.guest_company, b.referral_source, b.special_requests,
      b.guest_session_id, b.created_at,
      s.name AS space_name,
      st.name AS space_type_name,
      f.name AS floor_name,
      f.floor_number
    FROM bookings b
    JOIN spaces s ON s.id = b.space_id
    JOIN space_types st ON st.id = s.space_type_id
    JOIN floors f ON f.id = s.floor_id
    WHERE b.guest_session_id = $1
    ORDER BY b.start_time ASC
  `;

  const result = await query(sql, [sessionId]);

  // Get addons for all these bookings at once
  const bookingIds = result.rows.map(r => r.id);
  let addonsMap = {};
  if (bookingIds.length > 0) {
    const addonsResult = await query(
      `SELECT ba.booking_id, at.id AS addon_type_id, at.name, ba.price
       FROM booking_addons ba
       JOIN addon_types at ON at.id = ba.addon_type_id
       WHERE ba.booking_id = ANY($1)`,
      [bookingIds]
    );
    for (const a of addonsResult.rows) {
      if (!addonsMap[a.booking_id]) addonsMap[a.booking_id] = [];
      addonsMap[a.booking_id].push({
        id: a.addon_type_id,
        name: a.name,
        price: parseFloat(a.price).toFixed(2),
      });
    }
  }

  // Get promo codes for all bookings
  let promoMap = {};
  if (bookingIds.length > 0) {
    const promoResult = await query(
      `SELECT pu.booking_id, pc.code
       FROM promo_usage pu
       JOIN promo_codes pc ON pc.id = pu.promo_code_id
       WHERE pu.booking_id = ANY($1)`,
      [bookingIds]
    );
    for (const p of promoResult.rows) {
      promoMap[p.booking_id] = p.code;
    }
  }

  return result.rows.map(row => {
    row.addons = addonsMap[row.id] || [];
    row.promo_code = promoMap[row.id] || null;
    return formatBooking(row);
  });
}

/**
 * Cancel a booking. Only allowed if status is 'confirmed' and session owns it.
 */
async function cancelBooking(bookingId, sessionId) {
  // Get booking first
  const bookingResult = await query(
    `SELECT id, booking_ref, status, guest_session_id
     FROM bookings WHERE id = $1`,
    [bookingId]
  );

  if (bookingResult.rows.length === 0) {
    const err = new Error('Booking not found');
    err.statusCode = 404;
    err.code = 'BOOKING_NOT_FOUND';
    throw err;
  }

  const booking = bookingResult.rows[0];

  // Check session ownership
  if (sessionId && booking.guest_session_id && sessionId !== booking.guest_session_id) {
    const err = new Error('This booking does not belong to your session.');
    err.statusCode = 403;
    err.code = 'NOT_YOUR_BOOKING';
    throw err;
  }

  if (booking.status !== 'confirmed') {
    const err = new Error("Only bookings with status 'confirmed' can be cancelled.");
    err.statusCode = 400;
    err.code = 'CANNOT_CANCEL';
    throw err;
  }

  const result = await query(
    `UPDATE bookings SET status = 'cancelled' WHERE id = $1
     RETURNING id, booking_ref, status, updated_at`,
    [bookingId]
  );

  const updated = result.rows[0];
  return {
    id: updated.id,
    bookingRef: updated.booking_ref,
    status: updated.status,
    updatedAt: updated.updated_at.toISOString(),
  };
}

/**
 * Update booking status (admin). Validates the transition.
 */
async function updateBookingStatus(bookingId, newStatus) {
  const VALID_STATUSES = ['confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'];

  if (!VALID_STATUSES.includes(newStatus)) {
    const err = new Error('Invalid status value.');
    err.statusCode = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }

  const bookingResult = await query(
    'SELECT id, booking_ref, status FROM bookings WHERE id = $1',
    [bookingId]
  );

  if (bookingResult.rows.length === 0) {
    const err = new Error('Booking not found.');
    err.statusCode = 404;
    err.code = 'BOOKING_NOT_FOUND';
    throw err;
  }

  const result = await query(
    `UPDATE bookings SET status = $2 WHERE id = $1
     RETURNING id, booking_ref, status, updated_at`,
    [bookingId, newStatus]
  );

  const updated = result.rows[0];
  return {
    id: updated.id,
    bookingRef: updated.booking_ref,
    status: updated.status,
    updatedAt: updated.updated_at.toISOString(),
  };
}

/**
 * Get all bookings for admin with filtering and pagination.
 */
async function getAdminBookings(filters = {}) {
  const { status, floor, space_type, date_from, date_to, search, page, limit } = filters;

  const conditions = [];
  const params = [];
  let paramIdx = 0;

  // Status filter
  if (status) {
    const statuses = status.split(',').map(s => s.trim());
    paramIdx++;
    params.push(statuses);
    conditions.push(`b.status = ANY($${paramIdx})`);
  }

  // Floor filter
  if (floor) {
    paramIdx++;
    params.push(parseInt(floor, 10));
    conditions.push(`f.floor_number = $${paramIdx}`);
  }

  // Space type filter
  if (space_type) {
    paramIdx++;
    params.push(parseInt(space_type, 10));
    conditions.push(`st.id = $${paramIdx}`);
  }

  // Date range
  if (date_from) {
    paramIdx++;
    params.push(date_from);
    conditions.push(`b.booking_date >= $${paramIdx}`);
  }
  if (date_to) {
    paramIdx++;
    params.push(date_to);
    conditions.push(`b.booking_date <= $${paramIdx}`);
  }

  // Search
  if (search) {
    paramIdx++;
    params.push(`%${search.toLowerCase()}%`);
    conditions.push(`(LOWER(b.booking_ref) LIKE $${paramIdx} OR LOWER(b.guest_name) LIKE $${paramIdx})`);
  }

  const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

  // Count total
  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM bookings b
    JOIN spaces s ON s.id = b.space_id
    JOIN space_types st ON st.id = s.space_type_id
    JOIN floors f ON f.id = s.floor_id
    ${whereClause}
  `;
  const countResult = await query(countSql, params);
  const total = countResult.rows[0].total;

  // Pagination
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const totalPages = Math.ceil(total / limitNum);
  const offset = (pageNum - 1) * limitNum;

  // Fetch data
  const dataSql = `
    SELECT
      b.id, b.booking_ref, b.booking_date, b.start_time, b.end_time,
      b.duration_hours, b.total_price, b.status,
      b.guest_name, b.guest_email, b.created_at,
      s.id AS space_id, s.name AS space_name,
      st.name AS space_type_name,
      f.name AS floor_name, f.floor_number
    FROM bookings b
    JOIN spaces s ON s.id = b.space_id
    JOIN space_types st ON st.id = s.space_type_id
    JOIN floors f ON f.id = s.floor_id
    ${whereClause}
    ORDER BY b.start_time ASC
    LIMIT $${paramIdx + 1} OFFSET $${paramIdx + 2}
  `;
  params.push(limitNum, offset);
  const dataResult = await query(dataSql, params);

  // Get addons for all bookings in this page
  const bookingIds = dataResult.rows.map(r => r.id);
  let addonsMap = {};
  if (bookingIds.length > 0) {
    const addonsResult = await query(
      `SELECT ba.booking_id, at.name, ba.price
       FROM booking_addons ba
       JOIN addon_types at ON at.id = ba.addon_type_id
       WHERE ba.booking_id = ANY($1)`,
      [bookingIds]
    );
    for (const a of addonsResult.rows) {
      if (!addonsMap[a.booking_id]) addonsMap[a.booking_id] = [];
      addonsMap[a.booking_id].push({
        name: a.name,
        price: parseFloat(a.price).toFixed(2),
      });
    }
  }

  const data = dataResult.rows.map(row => ({
    id: row.id,
    bookingRef: row.booking_ref,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    space: {
      id: row.space_id,
      name: row.space_name,
      spaceType: row.space_type_name,
      floor: row.floor_name,
      floorNumber: row.floor_number,
    },
    date: row.booking_date instanceof Date ? row.booking_date.toISOString().split('T')[0] : row.booking_date,
    startTime: row.start_time instanceof Date ? row.start_time.toISOString() : row.start_time,
    endTime: row.end_time instanceof Date ? row.end_time.toISOString() : row.end_time,
    durationHours: parseFloat(row.duration_hours),
    totalPrice: parseFloat(row.total_price).toFixed(2),
    status: row.status,
    addons: addonsMap[row.id] || [],
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  }));

  return {
    data,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages,
    },
  };
}

/**
 * Get upcoming bookings for a specific space (next 24 hours).
 */
async function getSpaceBookings(spaceId) {
  const sql = `
    SELECT b.id, b.booking_ref, b.guest_name,
           b.start_time, b.end_time, b.status
    FROM bookings b
    WHERE b.space_id = $1
      AND b.start_time < NOW() + INTERVAL '24 hours'
      AND b.end_time > NOW()
      AND b.status NOT IN ('cancelled', 'no_show')
    ORDER BY b.start_time ASC
  `;

  const result = await query(sql, [spaceId]);

  return result.rows.map(row => ({
    id: row.id,
    bookingRef: row.booking_ref,
    guestName: row.guest_name,
    startTime: row.start_time.toISOString(),
    endTime: row.end_time.toISOString(),
    status: row.status,
  }));
}

module.exports = {
  createBooking,
  getBookingById,
  getBookingByReference,
  getSessionBookings,
  cancelBooking,
  updateBookingStatus,
  getAdminBookings,
  getSpaceBookings,
};
