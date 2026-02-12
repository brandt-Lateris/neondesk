/**
 * NeonDesk Database Seed Script
 *
 * Seeds all persistent data (floors, space_types, amenities, spaces,
 * space_amenities, addon_types, promo_codes) and demo ephemeral data
 * (a demo guest session with sample bookings and booking_addons).
 *
 * Usage: node src/db/seed.js
 * Or:    npm run seed
 */

const { pool, query, withTransaction } = require('../config/db');

// ============================================================
// Seed Data Definitions
// ============================================================

const FLOORS = [
  {
    id: 1,
    name: 'The Grid',
    description: 'Collaborative and social work environment -- open layout with community vibes, ideal for networking and team collaboration.',
    floor_number: 1,
  },
  {
    id: 2,
    name: 'The Vault',
    description: 'Focused and premium workspace -- quieter atmosphere with enhanced privacy, designed for deep work and executive needs.',
    floor_number: 2,
  },
];

const SPACE_TYPES = [
  { id: 1, name: 'Hot Desk', description: 'Flexible open seating on a first-come basis', icon: 'desk' },
  { id: 2, name: 'Dedicated Desk', description: 'Reserved desk with personal storage', icon: 'dedicated-desk' },
  { id: 3, name: 'Phone Booth', description: 'Private sound-insulated booth for calls', icon: 'phone-booth' },
  { id: 4, name: 'Meeting Room', description: 'Bookable room for team meetings', icon: 'meeting-room' },
  { id: 5, name: 'Private Office', description: 'Enclosed office space for focused work', icon: 'office' },
  { id: 6, name: 'Event Space', description: 'Large open area for events and workshops', icon: 'event' },
];

const AMENITIES = [
  { id: 1, name: 'External Monitor', icon: 'monitor' },
  { id: 2, name: 'Standing Desk', icon: 'standing-desk' },
  { id: 3, name: 'Whiteboard', icon: 'whiteboard' },
  { id: 4, name: 'Video Conferencing', icon: 'video' },
  { id: 5, name: 'Phone', icon: 'phone' },
  { id: 6, name: 'Printer Access', icon: 'printer' },
  { id: 7, name: 'Natural Light', icon: 'sun' },
  { id: 8, name: 'Power Outlets (4+)', icon: 'power' },
  { id: 9, name: 'Lockable Storage', icon: 'lock' },
  { id: 10, name: 'Coffee Machine', icon: 'coffee' },
];

const ADDON_TYPES = [
  {
    id: 1,
    name: 'Catering package -- coffee & snacks',
    price: 15.00,
    applicable_space_types: null, // ALL
    description: 'Freshly brewed coffee and a selection of pastries and snacks delivered to your space.',
  },
  {
    id: 2,
    name: 'AV equipment setup',
    price: 25.00,
    applicable_space_types: ['Meeting Room', 'Event Space'],
    description: 'Projector, screen, wireless presentation clicker, and speaker system setup.',
  },
  {
    id: 3,
    name: 'Extra monitor',
    price: 10.00,
    applicable_space_types: ['Hot Desk', 'Dedicated Desk'],
    description: 'Additional 27-inch external monitor for dual-screen productivity.',
  },
  {
    id: 4,
    name: 'Parking pass',
    price: 8.00,
    applicable_space_types: null, // ALL
    description: 'Reserved parking spot in the building garage for the duration of your booking.',
  },
];

const PROMO_CODES = [
  {
    code: 'FIRSTVISIT',
    discount_type: 'percentage',
    discount_value: 20,
    applicable_space_types: null, // ALL
  },
  {
    code: 'NEONVIP',
    discount_type: 'percentage',
    discount_value: 15,
    applicable_space_types: null, // ALL
  },
  {
    code: 'TEAMDAY',
    discount_type: 'fixed',
    discount_value: 10.00,
    applicable_space_types: ['Meeting Room', 'Event Space'],
  },
];

// Floor 1 -- "The Grid" (17 spaces)
// Floor 2 -- "The Vault" (15 spaces)
// position_x/y, width, height are placeholder layout values for the SVG floor map.
// Frontend developers will finalize these values when building the FloorMap component.

const SPACES = [
  // =============
  // Floor 1 -- The Grid
  // =============
  // Hot Desks A1-A4 (basic, $5/hr)
  { id: 1,  name: 'Circuit -- Hot Desk A1',      floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 5.00,  shape: 'rect', position_x: 50,  position_y: 50,  width: 80, height: 50, amenity_ids: [7, 8, 10] },
  { id: 2,  name: 'Pixel -- Hot Desk A2',        floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 5.00,  shape: 'rect', position_x: 150, position_y: 50,  width: 80, height: 50, amenity_ids: [7, 8, 10] },
  { id: 3,  name: 'Byte -- Hot Desk A3',         floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 5.00,  shape: 'rect', position_x: 250, position_y: 50,  width: 80, height: 50, amenity_ids: [8, 10] },
  { id: 4,  name: 'Node -- Hot Desk A4',         floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 5.00,  shape: 'rect', position_x: 350, position_y: 50,  width: 80, height: 50, amenity_ids: [8, 10] },
  // Hot Desks B1-B4 (premium, $7/hr, with monitor)
  { id: 5,  name: 'Render -- Hot Desk B1',       floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 7.00,  shape: 'rect', position_x: 50,  position_y: 130, width: 80, height: 50, amenity_ids: [1, 7, 8, 10] },
  { id: 6,  name: 'Kernel -- Hot Desk B2',       floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 7.00,  shape: 'rect', position_x: 150, position_y: 130, width: 80, height: 50, amenity_ids: [1, 7, 8, 10] },
  { id: 7,  name: 'Syntax -- Hot Desk B3',       floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 7.00,  shape: 'rect', position_x: 250, position_y: 130, width: 80, height: 50, amenity_ids: [1, 8, 10] },
  { id: 8,  name: 'Cache -- Hot Desk B4',        floor_id: 1, space_type_id: 1, capacity: 1,  hourly_rate: 7.00,  shape: 'rect', position_x: 350, position_y: 130, width: 80, height: 50, amenity_ids: [1, 8, 10] },
  // Dedicated Desks C1-C4 ($12/hr)
  { id: 9,  name: 'Terminal -- Dedicated Desk C1', floor_id: 1, space_type_id: 2, capacity: 1,  hourly_rate: 12.00, shape: 'rect', position_x: 50,  position_y: 230, width: 90, height: 55, amenity_ids: [1, 2, 7, 8, 9, 10] },
  { id: 10, name: 'Compile -- Dedicated Desk C2',  floor_id: 1, space_type_id: 2, capacity: 1,  hourly_rate: 12.00, shape: 'rect', position_x: 160, position_y: 230, width: 90, height: 55, amenity_ids: [1, 2, 7, 8, 9, 10] },
  { id: 11, name: 'Runtime -- Dedicated Desk C3',  floor_id: 1, space_type_id: 2, capacity: 1,  hourly_rate: 12.00, shape: 'rect', position_x: 270, position_y: 230, width: 90, height: 55, amenity_ids: [1, 7, 8, 9, 10] },
  { id: 12, name: 'Debug -- Dedicated Desk C4',    floor_id: 1, space_type_id: 2, capacity: 1,  hourly_rate: 12.00, shape: 'rect', position_x: 380, position_y: 230, width: 90, height: 55, amenity_ids: [1, 8, 9, 10] },
  // Phone Booths 1A-1B ($10/hr)
  { id: 13, name: 'Ping -- Phone Booth 1A',       floor_id: 1, space_type_id: 3, capacity: 1,  hourly_rate: 10.00, shape: 'roundedRect', position_x: 500, position_y: 50,  width: 60, height: 60, amenity_ids: [5, 8] },
  { id: 14, name: 'Echo -- Phone Booth 1B',       floor_id: 1, space_type_id: 3, capacity: 1,  hourly_rate: 10.00, shape: 'roundedRect', position_x: 500, position_y: 130, width: 60, height: 60, amenity_ids: [5, 8] },
  // Meeting Rooms 1A-1B
  { id: 15, name: 'Sync -- Meeting Room 1A',      floor_id: 1, space_type_id: 4, capacity: 4,  hourly_rate: 25.00, shape: 'rect', position_x: 50,  position_y: 340, width: 150, height: 100, amenity_ids: [1, 3, 4, 5, 7, 8, 10] },
  { id: 16, name: 'Merge -- Meeting Room 1B',     floor_id: 1, space_type_id: 4, capacity: 8,  hourly_rate: 40.00, shape: 'rect', position_x: 230, position_y: 340, width: 200, height: 100, amenity_ids: [1, 3, 4, 5, 7, 8, 10] },
  // Private Office 1
  { id: 17, name: 'Firewall -- Private Office 1', floor_id: 1, space_type_id: 5, capacity: 3,  hourly_rate: 35.00, shape: 'rect', position_x: 460, position_y: 340, width: 130, height: 100, amenity_ids: [1, 2, 5, 7, 8, 9, 10] },

  // =============
  // Floor 2 -- The Vault
  // =============
  // Hot Desks D1-D4 ($8/hr)
  { id: 18, name: 'Phantom -- Hot Desk D1',       floor_id: 2, space_type_id: 1, capacity: 1,  hourly_rate: 8.00,  shape: 'rect', position_x: 50,  position_y: 50,  width: 80, height: 50, amenity_ids: [1, 7, 8, 10] },
  { id: 19, name: 'Cipher -- Hot Desk D2',        floor_id: 2, space_type_id: 1, capacity: 1,  hourly_rate: 8.00,  shape: 'rect', position_x: 150, position_y: 50,  width: 80, height: 50, amenity_ids: [1, 7, 8, 10] },
  { id: 20, name: 'Stealth -- Hot Desk D3',       floor_id: 2, space_type_id: 1, capacity: 1,  hourly_rate: 8.00,  shape: 'rect', position_x: 250, position_y: 50,  width: 80, height: 50, amenity_ids: [7, 8, 10] },
  { id: 21, name: 'Shadow -- Hot Desk D4',        floor_id: 2, space_type_id: 1, capacity: 1,  hourly_rate: 8.00,  shape: 'rect', position_x: 350, position_y: 50,  width: 80, height: 50, amenity_ids: [7, 8, 10] },
  // Dedicated Desks E1-E4 ($15/hr)
  { id: 22, name: 'Vault -- Dedicated Desk E1',   floor_id: 2, space_type_id: 2, capacity: 1,  hourly_rate: 15.00, shape: 'rect', position_x: 50,  position_y: 150, width: 90, height: 55, amenity_ids: [1, 2, 7, 8, 9, 10] },
  { id: 23, name: 'Keystone -- Dedicated Desk E2', floor_id: 2, space_type_id: 2, capacity: 1, hourly_rate: 15.00, shape: 'rect', position_x: 160, position_y: 150, width: 90, height: 55, amenity_ids: [1, 2, 7, 8, 9, 10] },
  { id: 24, name: 'Archive -- Dedicated Desk E3', floor_id: 2, space_type_id: 2, capacity: 1,  hourly_rate: 15.00, shape: 'rect', position_x: 270, position_y: 150, width: 90, height: 55, amenity_ids: [1, 2, 7, 8, 9, 10] },
  { id: 25, name: 'Nexus -- Dedicated Desk E4',   floor_id: 2, space_type_id: 2, capacity: 1,  hourly_rate: 15.00, shape: 'rect', position_x: 380, position_y: 150, width: 90, height: 55, amenity_ids: [1, 2, 7, 8, 9, 10] },
  // Phone Booths 2A-2B ($12/hr, with video conferencing)
  { id: 26, name: 'Signal -- Phone Booth 2A',     floor_id: 2, space_type_id: 3, capacity: 1,  hourly_rate: 12.00, shape: 'roundedRect', position_x: 500, position_y: 50,  width: 60, height: 60, amenity_ids: [4, 5, 8] },
  { id: 27, name: 'Beacon -- Phone Booth 2B',     floor_id: 2, space_type_id: 3, capacity: 1,  hourly_rate: 12.00, shape: 'roundedRect', position_x: 500, position_y: 130, width: 60, height: 60, amenity_ids: [4, 5, 8] },
  // Meeting Rooms 2A-2B
  { id: 28, name: 'Bandwidth -- Meeting Room 2A', floor_id: 2, space_type_id: 4, capacity: 6,  hourly_rate: 35.00, shape: 'rect', position_x: 50,  position_y: 270, width: 170, height: 110, amenity_ids: [1, 3, 4, 5, 7, 8, 10] },
  { id: 29, name: 'Protocol -- Meeting Room 2B',  floor_id: 2, space_type_id: 4, capacity: 12, hourly_rate: 60.00, shape: 'rect', position_x: 250, position_y: 270, width: 220, height: 110, amenity_ids: [1, 3, 4, 5, 7, 8, 10] },
  // Private Offices 2A-2B
  { id: 30, name: 'Mainframe -- Private Office 2A', floor_id: 2, space_type_id: 5, capacity: 4, hourly_rate: 45.00, shape: 'rect', position_x: 50,  position_y: 410, width: 140, height: 90, amenity_ids: [1, 2, 4, 5, 7, 8, 9, 10] },
  { id: 31, name: 'Bastion -- Private Office 2B',   floor_id: 2, space_type_id: 5, capacity: 2, hourly_rate: 40.00, shape: 'rect', position_x: 210, position_y: 410, width: 120, height: 90, amenity_ids: [1, 2, 5, 7, 8, 9, 10] },
  // Event Space
  { id: 32, name: 'Hyperion -- Event Space',        floor_id: 2, space_type_id: 6, capacity: 12, hourly_rate: 75.00, shape: 'rect', position_x: 360, position_y: 410, width: 230, height: 110, amenity_ids: [1, 3, 4, 5, 7, 8, 10] },
];

// Sample bookings for the demo session.
// Dates are relative to "today" and "tomorrow" at seed time.
const SAMPLE_BOOKINGS = [
  {
    space_id: 1,   // Circuit -- Hot Desk A1
    day_offset: 0, // Today
    start_hour: 9, end_hour: 12,
    guest_name: 'Alex Chen', guest_email: 'alex.chen@demo.com',
    guest_company: 'TechForward Inc', referral_source: 'Google',
    status: 'in_progress',
    addon_type_ids: [4], // Parking pass
  },
  {
    space_id: 15,  // Sync -- Meeting Room 1A
    day_offset: 0,
    start_hour: 10, end_hour: 11, start_min: 0, end_min: 30,
    guest_name: 'Jordan Rivera', guest_email: 'jordan.r@demo.com',
    guest_company: 'Creative Minds LLC', referral_source: 'Referral',
    status: 'checked_in',
    addon_type_ids: [1, 2], // Catering, AV equipment
  },
  {
    space_id: 28,  // Bandwidth -- Meeting Room 2A
    day_offset: 0,
    start_hour: 13, end_hour: 16,
    guest_name: 'Sam Nakamura', guest_email: 'sam.n@demo.com',
    guest_company: 'DataStream Corp', referral_source: 'Social media',
    status: 'confirmed',
    addon_type_ids: [2], // AV equipment
  },
  {
    space_id: 9,   // Terminal -- Dedicated Desk C1
    day_offset: 0,
    start_hour: 9, end_hour: 17,
    guest_name: 'Morgan Blake', guest_email: 'morgan.b@demo.com',
    guest_company: 'Blake Consulting', referral_source: 'Word of mouth',
    status: 'in_progress',
    addon_type_ids: [3, 4], // Extra monitor, Parking pass
  },
  {
    space_id: 17,  // Firewall -- Private Office 1
    day_offset: 0,
    start_hour: 11, end_hour: 15,
    guest_name: 'Taylor Osei', guest_email: 'taylor.o@demo.com',
    guest_company: 'Osei Ventures', referral_source: 'Google',
    status: 'confirmed',
    addon_type_ids: [1], // Catering
  },
  {
    space_id: 29,  // Protocol -- Meeting Room 2B
    day_offset: 0,
    start_hour: 14, end_hour: 17,
    guest_name: 'Riley Johnson', guest_email: 'riley.j@demo.com',
    guest_company: 'Johnson & Partners', referral_source: 'Referral',
    status: 'confirmed',
    addon_type_ids: [1, 2], // Catering, AV equipment
  },
  {
    space_id: 18,  // Phantom -- Hot Desk D1
    day_offset: 1, // Tomorrow
    start_hour: 9, end_hour: 13,
    guest_name: 'Casey Kim', guest_email: 'casey.k@demo.com',
    guest_company: null, referral_source: 'Social media',
    status: 'confirmed',
    addon_type_ids: [],
  },
  {
    space_id: 32,  // Hyperion -- Event Space
    day_offset: 1,
    start_hour: 10, end_hour: 18,
    guest_name: 'Dana Petrov', guest_email: 'dana.p@demo.com',
    guest_company: 'Petrov Events', referral_source: 'Word of mouth',
    status: 'confirmed',
    addon_type_ids: [1, 2, 4], // Catering, AV equipment, Parking pass
  },
  {
    space_id: 30,  // Mainframe -- Private Office 2A
    day_offset: 0,
    start_hour: 9, end_hour: 12,
    guest_name: 'Avery Lin', guest_email: 'avery.l@demo.com',
    guest_company: 'Lin Digital', referral_source: 'Google',
    status: 'completed',
    addon_type_ids: [],
  },
  {
    space_id: 2,   // Pixel -- Hot Desk A2
    day_offset: 0,
    start_hour: 15, end_hour: 18,
    guest_name: 'Jamie Ortiz', guest_email: 'jamie.o@demo.com',
    guest_company: null, referral_source: 'Other',
    status: 'confirmed',
    addon_type_ids: [],
  },
];

// ============================================================
// Helper Functions
// ============================================================

/**
 * Build a date string and timestamp for a booking relative to today.
 */
function buildBookingTimes(dayOffset, startHour, endHour, startMin = 0, endMin = 0) {
  const today = new Date();
  const bookingDate = new Date(today);
  bookingDate.setDate(today.getDate() + dayOffset);

  const dateStr = bookingDate.toISOString().split('T')[0]; // YYYY-MM-DD

  const startTime = new Date(bookingDate);
  startTime.setHours(startHour, startMin, 0, 0);

  const endTime = new Date(bookingDate);
  endTime.setHours(endHour, endMin, 0, 0);

  const durationMs = endTime.getTime() - startTime.getTime();
  const durationHours = durationMs / (1000 * 60 * 60);

  return { dateStr, startTime, endTime, durationHours };
}

/**
 * Generate a booking reference: ND-YYYYMMDD-NNNN
 */
function generateBookingRef(dateStr, sequenceNumber) {
  const datePart = dateStr.replace(/-/g, '');
  const seqPart = String(sequenceNumber).padStart(4, '0');
  return `ND-${datePart}-${seqPart}`;
}

/**
 * Look up the addon price by addon_type_id from the ADDON_TYPES array.
 */
function getAddonPrice(addonTypeId) {
  const addon = ADDON_TYPES.find((a) => a.id === addonTypeId);
  return addon ? addon.price : 0;
}

/**
 * Look up the hourly rate of a space by space_id from the SPACES array.
 */
function getSpaceRate(spaceId) {
  const space = SPACES.find((s) => s.id === spaceId);
  return space ? space.hourly_rate : 0;
}

// ============================================================
// Seed Execution
// ============================================================

async function seed() {
  console.log('[Seed] Starting database seed...');

  try {
    // ---- Floors ----
    console.log('[Seed] Inserting floors...');
    for (const floor of FLOORS) {
      await query(
        `INSERT INTO floors (id, name, description, floor_number)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET name = $2, description = $3, floor_number = $4`,
        [floor.id, floor.name, floor.description, floor.floor_number]
      );
    }
    // Reset sequence
    await query(`SELECT setval('floors_id_seq', (SELECT MAX(id) FROM floors))`);

    // ---- Space Types ----
    console.log('[Seed] Inserting space types...');
    for (const st of SPACE_TYPES) {
      await query(
        `INSERT INTO space_types (id, name, description, icon)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET name = $2, description = $3, icon = $4`,
        [st.id, st.name, st.description, st.icon]
      );
    }
    await query(`SELECT setval('space_types_id_seq', (SELECT MAX(id) FROM space_types))`);

    // ---- Amenities ----
    console.log('[Seed] Inserting amenities...');
    for (const am of AMENITIES) {
      await query(
        `INSERT INTO amenities (id, name, icon)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET name = $2, icon = $3`,
        [am.id, am.name, am.icon]
      );
    }
    await query(`SELECT setval('amenities_id_seq', (SELECT MAX(id) FROM amenities))`);

    // ---- Add-on Types ----
    console.log('[Seed] Inserting addon types...');
    for (const at of ADDON_TYPES) {
      await query(
        `INSERT INTO addon_types (id, name, price, applicable_space_types, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET name = $2, price = $3, applicable_space_types = $4, description = $5`,
        [at.id, at.name, at.price, at.applicable_space_types, at.description]
      );
    }
    await query(`SELECT setval('addon_types_id_seq', (SELECT MAX(id) FROM addon_types))`);

    // ---- Promo Codes ----
    console.log('[Seed] Inserting promo codes...');
    for (const pc of PROMO_CODES) {
      await query(
        `INSERT INTO promo_codes (code, discount_type, discount_value, applicable_space_types)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (code) DO UPDATE SET discount_type = $2, discount_value = $3, applicable_space_types = $4, is_active = TRUE`,
        [pc.code, pc.discount_type, pc.discount_value, pc.applicable_space_types]
      );
    }

    // ---- Spaces ----
    console.log('[Seed] Inserting spaces...');
    for (const sp of SPACES) {
      await query(
        `INSERT INTO spaces (id, name, floor_id, space_type_id, capacity, hourly_rate, is_available, position_x, position_y, width, height, shape)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO UPDATE SET
           name = $2, floor_id = $3, space_type_id = $4, capacity = $5,
           hourly_rate = $6, is_available = TRUE, position_x = $7, position_y = $8,
           width = $9, height = $10, shape = $11`,
        [
          sp.id, sp.name, sp.floor_id, sp.space_type_id, sp.capacity,
          sp.hourly_rate, sp.position_x, sp.position_y, sp.width, sp.height, sp.shape,
        ]
      );
    }
    await query(`SELECT setval('spaces_id_seq', (SELECT MAX(id) FROM spaces))`);

    // ---- Space Amenities ----
    console.log('[Seed] Inserting space amenities...');
    // Clear existing space_amenities (idempotent re-seed)
    await query('DELETE FROM space_amenities');
    for (const sp of SPACES) {
      for (const amenityId of sp.amenity_ids) {
        await query(
          `INSERT INTO space_amenities (space_id, amenity_id) VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [sp.id, amenityId]
        );
      }
    }

    // ---- Demo Guest Session ----
    console.log('[Seed] Creating demo guest session...');
    // Use a fixed UUID for the demo session so we can reference it
    const DEMO_SESSION_ID = '00000000-0000-4000-a000-000000000001';
    const demoTtlHours = parseInt(process.env.DEMO_SESSION_TTL_HOURS, 10) || 24;

    await query(
      `INSERT INTO guest_sessions (id, created_at, expires_at)
       VALUES ($1, NOW(), NOW() + $2::interval)
       ON CONFLICT (id) DO UPDATE SET expires_at = NOW() + $2::interval`,
      [DEMO_SESSION_ID, `${demoTtlHours} hours`]
    );

    // ---- Sample Bookings ----
    console.log('[Seed] Inserting sample bookings...');
    // First, clear any existing demo bookings to avoid duplicates
    await query(`DELETE FROM bookings WHERE guest_session_id = $1`, [DEMO_SESSION_ID]);

    // Track booking sequence per date for reference generation
    const dateSeqMap = {};

    for (const sb of SAMPLE_BOOKINGS) {
      const { dateStr, startTime, endTime, durationHours } = buildBookingTimes(
        sb.day_offset,
        sb.start_hour,
        sb.end_hour,
        sb.start_min || 0,
        sb.end_min || 0
      );

      // Increment sequence for this date
      if (!dateSeqMap[dateStr]) {
        // Check existing bookings for this date to get the right starting sequence
        const existingCount = await query(
          'SELECT COUNT(*) AS cnt FROM bookings WHERE booking_date = $1',
          [dateStr]
        );
        dateSeqMap[dateStr] = parseInt(existingCount.rows[0].cnt, 10);
      }
      dateSeqMap[dateStr] += 1;
      const bookingRef = generateBookingRef(dateStr, dateSeqMap[dateStr]);

      // Calculate prices
      const hourlyRate = getSpaceRate(sb.space_id);
      const basePrice = durationHours * hourlyRate;
      let addonTotal = 0;
      for (const addonId of sb.addon_type_ids) {
        addonTotal += getAddonPrice(addonId);
      }
      const totalPrice = basePrice + addonTotal;

      // Insert booking
      const bookingResult = await query(
        `INSERT INTO bookings (
           booking_ref, guest_session_id, space_id, booking_date,
           start_time, end_time, duration_hours, base_price,
           addon_total, discount_amount, total_price, status,
           guest_name, guest_email, guest_phone, guest_company,
           referral_source, special_requests
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, $10, $11, $12, $13, NULL, $14, $15, NULL)
         RETURNING id`,
        [
          bookingRef, DEMO_SESSION_ID, sb.space_id, dateStr,
          startTime.toISOString(), endTime.toISOString(), durationHours, basePrice,
          addonTotal, totalPrice, sb.status,
          sb.guest_name, sb.guest_email, sb.guest_company || null, sb.referral_source || null,
        ]
      );
      const bookingId = bookingResult.rows[0].id;

      // Insert booking addons
      for (const addonId of sb.addon_type_ids) {
        const addonPrice = getAddonPrice(addonId);
        await query(
          `INSERT INTO booking_addons (booking_id, addon_type_id, price)
           VALUES ($1, $2, $3)`,
          [bookingId, addonId, addonPrice]
        );
      }

      console.log(`  [Seed] Booking ${bookingRef}: ${sb.guest_name} at space #${sb.space_id} (${sb.status})`);
    }

    console.log('[Seed] Database seeding completed successfully!');
    console.log(`[Seed] Summary: ${FLOORS.length} floors, ${SPACE_TYPES.length} space types, ${AMENITIES.length} amenities, ${SPACES.length} spaces, ${ADDON_TYPES.length} addon types, ${PROMO_CODES.length} promo codes, ${SAMPLE_BOOKINGS.length} sample bookings`);
  } catch (err) {
    console.error('[Seed] Error during seeding:', err);
    throw err;
  }
}

// ============================================================
// Main entry point
// ============================================================

if (require.main === module) {
  seed()
    .then(() => {
      console.log('[Seed] Done. Exiting.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err.message);
      process.exit(1);
    });
}

module.exports = { seed, DEMO_SESSION_ID: '00000000-0000-4000-a000-000000000001' };
