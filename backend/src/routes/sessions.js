// =============================================================
// NeonDesk -- Sessions Routes (PostgreSQL)
// =============================================================

const express = require('express');
const router = express.Router();
const sessionService = require('../services/sessionService');

// -----------------------------------------------------------------
// POST /api/sessions -- Create a new guest session
// -----------------------------------------------------------------
router.post('/sessions', async (_req, res, next) => {
  try {
    const session = await sessionService.createSession();
    res.status(201).json({ data: session });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// GET /api/sessions/:id -- Get session info
// -----------------------------------------------------------------
router.get('/sessions/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const session = await sessionService.getSession(id);

    if (!session) {
      return res.status(404).json({
        error: { code: 'SESSION_NOT_FOUND', message: 'Session not found or expired.' },
      });
    }

    res.json({ data: session });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------
// DELETE /api/sessions/:id -- Delete a session
// -----------------------------------------------------------------
router.delete('/sessions/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await sessionService.deleteSession(id);

    if (!deleted) {
      return res.status(404).json({
        error: { code: 'SESSION_NOT_FOUND', message: 'Session not found or expired.' },
      });
    }

    res.json({
      data: { message: 'Session deleted successfully' },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
