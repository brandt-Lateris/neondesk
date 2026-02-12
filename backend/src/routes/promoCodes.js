// =============================================================
// NeonDesk -- Promo Codes Routes (PostgreSQL)
// =============================================================

const express = require('express');
const router = express.Router();
const promoService = require('../services/promoService');

// -----------------------------------------------------------------
// POST /api/promo/validate -- Validate a promo code
// Also aliased at /api/promo-codes/validate for convenience
// -----------------------------------------------------------------
async function validatePromoHandler(req, res, next) {
  try {
    const { code, sessionId, spaceType, baseAmount } = req.body;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Promo code is required' },
      });
    }

    const result = await promoService.validatePromoCode(code, sessionId, spaceType, baseAmount);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

router.post('/promo/validate', validatePromoHandler);
router.post('/promo-codes/validate', validatePromoHandler);

module.exports = router;
