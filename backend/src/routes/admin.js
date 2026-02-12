// =============================================================
// NeonDesk -- Admin Routes (PostgreSQL)
// =============================================================

const express = require('express');
const router = express.Router();
const bookingService = require('../services/bookingService');
const analyticsService = require('../services/analyticsService');
const { testConnection } = require('../config/db');

// =====================================================================
// ADMIN BOOKINGS
// =====================================================================

// -----------------------------------------------------------------
// GET /api/admin/bookings -- List all bookings with filters
// -----------------------------------------------------------------
router.get('/admin/bookings', async (req, res, next) => {
  try {
    const result = await bookingService.getAdminBookings(req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// PATCH /api/admin/bookings/:id/status -- Update booking status
// -----------------------------------------------------------------
router.patch('/admin/bookings/:id/status', async (req, res, next) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    if (isNaN(bookingId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Booking ID must be an integer' },
      });
    }

    const { status } = req.body;
    const result = await bookingService.updateBookingStatus(bookingId, status);
    res.json({ data: result });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        error: { code: err.code, message: err.message },
      });
    }
    next(err);
  }
});

// =====================================================================
// ADMIN SPACES
// =====================================================================

// -----------------------------------------------------------------
// GET /api/admin/spaces -- List all spaces for management
// -----------------------------------------------------------------
router.get('/admin/spaces', async (_req, res, next) => {
  try {
    const spaces = await analyticsService.getAdminSpaces();
    res.json({ data: spaces });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// PATCH /api/admin/spaces/:id -- Update space details
// -----------------------------------------------------------------
router.patch('/admin/spaces/:id', async (req, res, next) => {
  try {
    const spaceId = parseInt(req.params.id, 10);
    if (isNaN(spaceId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Space ID must be an integer' },
      });
    }

    const { name, hourlyRate, capacity, isAvailable, amenityIds } = req.body;
    const result = await analyticsService.updateSpace(spaceId, {
      name, hourlyRate, capacity, isAvailable, amenityIds,
    });

    if (!result) {
      return res.status(404).json({
        error: { code: 'SPACE_NOT_FOUND', message: 'Space not found' },
      });
    }

    res.json({ data: result });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// PUT /api/admin/spaces/:id/availability -- Toggle availability
// -----------------------------------------------------------------
router.put('/admin/spaces/:id/availability', async (req, res, next) => {
  try {
    const spaceId = parseInt(req.params.id, 10);
    if (isNaN(spaceId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Space ID must be an integer' },
      });
    }

    const { isAvailable } = req.body;
    const result = await analyticsService.toggleSpaceAvailability(spaceId, isAvailable);

    if (!result) {
      return res.status(404).json({
        error: { code: 'SPACE_NOT_FOUND', message: 'Space not found' },
      });
    }

    res.json({ data: result });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/admin/spaces/:id/bookings -- Upcoming bookings for a space
// -----------------------------------------------------------------
router.get('/admin/spaces/:id/bookings', async (req, res, next) => {
  try {
    const spaceId = parseInt(req.params.id, 10);
    if (isNaN(spaceId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Space ID must be an integer' },
      });
    }

    const bookings = await bookingService.getSpaceBookings(spaceId);
    res.json({ data: bookings });
  } catch (err) {
    next(err);
  }
});

// =====================================================================
// ADMIN ANALYTICS
// =====================================================================

// -----------------------------------------------------------------
// GET /api/admin/analytics/overview -- Quick stats
// Also aliased at /api/admin/analytics/occupancy
// -----------------------------------------------------------------
async function analyticsOverviewHandler(_req, res, next) {
  try {
    const stats = await analyticsService.getQuickStats();
    res.json({ data: stats });
  } catch (err) {
    next(err);
  }
}
router.get('/admin/analytics/overview', analyticsOverviewHandler);
router.get('/admin/analytics/occupancy', analyticsOverviewHandler);

// -----------------------------------------------------------------
// GET /api/admin/analytics/bookings-chart -- Bookings per day (7 days)
// Also aliased at /api/admin/analytics/bookings
// -----------------------------------------------------------------
async function analyticsBookingsHandler(req, res, next) {
  try {
    const days = parseInt(req.query.days, 10) || 7;
    const data = await analyticsService.getBookingsByDay(days);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
router.get('/admin/analytics/bookings-chart', analyticsBookingsHandler);
router.get('/admin/analytics/bookings', analyticsBookingsHandler);

// -----------------------------------------------------------------
// GET /api/admin/analytics/revenue-chart -- Revenue per day (7 days)
// Also aliased at /api/admin/analytics/revenue
// -----------------------------------------------------------------
async function analyticsRevenueHandler(req, res, next) {
  try {
    const days = parseInt(req.query.days, 10) || 7;
    const data = await analyticsService.getRevenueByDay(days);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
router.get('/admin/analytics/revenue-chart', analyticsRevenueHandler);
router.get('/admin/analytics/revenue', analyticsRevenueHandler);

// -----------------------------------------------------------------
// GET /api/admin/analytics/popular-spaces -- Top 10 most-booked spaces
// -----------------------------------------------------------------
router.get('/admin/analytics/popular-spaces', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const data = await analyticsService.getPopularSpaces(limit);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/admin/analytics/peak-hours -- Booking density heatmap
// -----------------------------------------------------------------
router.get('/admin/analytics/peak-hours', async (_req, res, next) => {
  try {
    const data = await analyticsService.getPeakHours();
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/admin/analytics/floor-comparison -- Floor vs floor stats
// -----------------------------------------------------------------
router.get('/admin/analytics/floor-comparison', async (_req, res, next) => {
  try {
    const data = await analyticsService.getFloorComparison();
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/admin/analytics/space-type-breakdown -- Bookings by type
// -----------------------------------------------------------------
router.get('/admin/analytics/space-type-breakdown', async (_req, res, next) => {
  try {
    const data = await analyticsService.getSpaceTypeBreakdown();
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/admin/stats -- Quick stats (legacy/convenience endpoint)
// -----------------------------------------------------------------
router.get('/admin/stats', async (_req, res, next) => {
  try {
    const stats = await analyticsService.getQuickStats();
    res.json({ data: stats });
  } catch (err) {
    next(err);
  }
});

// =====================================================================
// HEALTH CHECK
// =====================================================================

// -----------------------------------------------------------------
// GET /api/health -- Health check
// -----------------------------------------------------------------
router.get('/health', async (_req, res) => {
  let dbStatus = 'unknown';
  try {
    const connected = await testConnection();
    dbStatus = connected ? 'connected' : 'disconnected';
  } catch (_err) {
    dbStatus = 'error';
  }

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    database: dbStatus,
  });
});

module.exports = router;
