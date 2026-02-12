// =============================================================
// NeonDesk -- Bookings Routes (PostgreSQL)
// =============================================================

const express = require('express');
const router = express.Router();
const bookingService = require('../services/bookingService');
const { validateEmail, validateTimeSlot } = require('../utils/helpers');

const VALID_REFERRAL_SOURCES = ['Word of mouth', 'Social media', 'Google', 'Referral', 'Other'];

// -----------------------------------------------------------------
// POST /api/bookings -- Create a new booking
// -----------------------------------------------------------------
router.post('/bookings', async (req, res, next) => {
  try {
    const {
      spaceId,
      date,
      startTime,
      endTime,
      guestName,
      guestEmail,
      guestPhone,
      guestCompany,
      referralSource,
      specialRequests,
      addons,
      promoCode,
    } = req.body;

    // Validation
    const validationErrors = {};

    if (!spaceId || typeof spaceId !== 'number') {
      validationErrors.spaceId = 'spaceId is required and must be an integer';
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      validationErrors.date = 'date is required in YYYY-MM-DD format';
    }

    const timeValidation = validateTimeSlot(startTime, endTime);
    if (!timeValidation.valid) {
      timeValidation.errors.forEach(e => {
        if (e.includes('startTime')) validationErrors.startTime = e;
        else if (e.includes('endTime')) validationErrors.endTime = e;
        else validationErrors.timeSlot = e;
      });
    }

    if (!guestName || typeof guestName !== 'string' || guestName.trim().length < 2) {
      validationErrors.guestName = 'Guest name is required (minimum 2 characters)';
    }

    if (!guestEmail || !validateEmail(guestEmail)) {
      validationErrors.guestEmail = 'Valid email address is required';
    }

    if (guestPhone && !/^\d{7,15}$/.test(guestPhone.replace(/[^0-9]/g, ''))) {
      validationErrors.guestPhone = 'Phone number must be 7-15 digits';
    }

    if (referralSource && !VALID_REFERRAL_SOURCES.includes(referralSource)) {
      validationErrors.referralSource = `Must be one of: ${VALID_REFERRAL_SOURCES.join(', ')}`;
    }

    if (Object.keys(validationErrors).length > 0) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: validationErrors,
        },
      });
    }

    const booking = await bookingService.createBooking({
      spaceId,
      date,
      startTime,
      endTime,
      guestName,
      guestEmail,
      guestPhone,
      guestCompany,
      referralSource,
      specialRequests,
      addons,
      promoCode,
      sessionId: req.sessionId,
    });

    res.status(201).json({ data: booking });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        error: { code: err.code, message: err.message },
      });
    }
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/bookings/ref/:ref -- Get booking by reference
// NOTE: Must be defined BEFORE /bookings/:id to avoid :id capturing "ref"
// -----------------------------------------------------------------
router.get('/bookings/ref/:ref', async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingByReference(req.params.ref);

    if (!booking) {
      return res.status(404).json({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' },
      });
    }

    res.json({ data: booking });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/bookings/:id -- Get booking detail
// -----------------------------------------------------------------
router.get('/bookings/:id', async (req, res, next) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    if (isNaN(bookingId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Booking ID must be an integer' },
      });
    }

    const booking = await bookingService.getBookingById(bookingId);

    if (!booking) {
      return res.status(404).json({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' },
      });
    }

    res.json({ data: booking });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// PATCH /api/bookings/:id/cancel -- Cancel a booking
// -----------------------------------------------------------------
router.patch('/bookings/:id/cancel', async (req, res, next) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    if (isNaN(bookingId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Booking ID must be an integer' },
      });
    }

    const result = await bookingService.cancelBooking(bookingId, req.sessionId);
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

// -----------------------------------------------------------------
// GET /api/sessions/:sessionId/bookings -- Bookings for a session
// -----------------------------------------------------------------
router.get('/sessions/:sessionId/bookings', async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const bookings = await bookingService.getSessionBookings(sessionId);
    res.json({ data: bookings });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
