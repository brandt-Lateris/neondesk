// =============================================================
// NeonDesk -- Spaces & Floors Routes (PostgreSQL)
// =============================================================

const express = require('express');
const router = express.Router();
const spaceService = require('../services/spaceService');

// -----------------------------------------------------------------
// GET /api/spaces -- List all spaces with filtering/searching/sorting
// -----------------------------------------------------------------
router.get('/spaces', async (req, res, next) => {
  try {
    const spaces = await spaceService.getSpaces(req.query);
    res.json({ data: spaces });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/spaces/:id -- Single space detail
// -----------------------------------------------------------------
router.get('/spaces/:id', async (req, res, next) => {
  try {
    const spaceId = parseInt(req.params.id, 10);
    if (isNaN(spaceId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Space ID must be an integer' },
      });
    }

    const space = await spaceService.getSpaceById(spaceId);

    if (!space) {
      return res.status(404).json({
        error: { code: 'SPACE_NOT_FOUND', message: 'Space not found' },
      });
    }

    res.json({ data: space });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/spaces/:id/availability -- Availability timeline data
// -----------------------------------------------------------------
router.get('/spaces/:id/availability', async (req, res, next) => {
  try {
    const spaceId = parseInt(req.params.id, 10);
    if (isNaN(spaceId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Space ID must be an integer' },
      });
    }

    // Verify the space exists
    const space = await spaceService.getSpaceById(spaceId);
    if (!space) {
      return res.status(404).json({
        error: { code: 'SPACE_NOT_FOUND', message: 'Space not found' },
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const date = req.query.date || today;
    const week = req.query.week === 'true';

    if (week) {
      const data = await spaceService.getSpaceWeekAvailability(spaceId, date);
      return res.json({ data });
    }

    const data = await spaceService.getSpaceAvailability(spaceId, date);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/floors -- List all floors
// -----------------------------------------------------------------
router.get('/floors', async (_req, res, next) => {
  try {
    const floors = await spaceService.getFloors();
    res.json({ data: floors });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/floors/:id/map -- Floor map data with space positions
// -----------------------------------------------------------------
router.get('/floors/:id/map', async (req, res, next) => {
  try {
    const floorId = parseInt(req.params.id, 10);
    if (isNaN(floorId)) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Floor ID must be an integer' },
      });
    }

    const data = await spaceService.getFloorMap(floorId);

    if (!data) {
      return res.status(404).json({
        error: { code: 'FLOOR_NOT_FOUND', message: 'Floor not found' },
      });
    }

    res.json({ data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
