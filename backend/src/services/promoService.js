// =============================================================
// NeonDesk -- Promo Code Service (PostgreSQL)
// =============================================================

const { query } = require('../config/db');

/**
 * Validate a promo code.
 * Checks: existence, active status, session usage, space type applicability, and calculates discount.
 *
 * @param {string} code - The promo code to validate
 * @param {string} sessionId - Guest session UUID
 * @param {string} spaceType - Space type name (e.g., 'Meeting Room')
 * @param {number} baseAmount - The base price to calculate discount against
 * @returns {Promise<object>} Validation result
 */
async function validatePromoCode(code, sessionId, spaceType, baseAmount) {
  if (!code || typeof code !== 'string') {
    return {
      valid: false,
      code: '',
      error: 'VALIDATION_ERROR',
      message: 'Promo code is required',
    };
  }

  const upperCode = code.toUpperCase().trim();

  // Look up the promo code
  const promoResult = await query(
    `SELECT id, code, discount_type, discount_value, applicable_space_types
     FROM promo_codes
     WHERE UPPER(code) = $1 AND is_active = TRUE`,
    [upperCode]
  );

  if (promoResult.rows.length === 0) {
    return {
      valid: false,
      code: upperCode,
      error: 'INVALID_CODE',
      message: 'Invalid promo code',
    };
  }

  const promo = promoResult.rows[0];

  // Check if already used in this session
  if (sessionId) {
    const usageResult = await query(
      `SELECT id FROM promo_usage
       WHERE promo_code_id = $1 AND guest_session_id = $2`,
      [promo.id, sessionId]
    );

    if (usageResult.rows.length > 0) {
      return {
        valid: false,
        code: upperCode,
        error: 'ALREADY_USED',
        message: 'This promo code has already been used',
      };
    }
  }

  // Check applicable space types
  if (promo.applicable_space_types && promo.applicable_space_types.length > 0) {
    if (!spaceType) {
      const typeList = promo.applicable_space_types.join(' and ');
      return {
        valid: false,
        code: upperCode,
        error: 'MISSING_SPACE_TYPE',
        message: `This promo code is only valid for ${typeList} bookings. Please specify a space type.`,
      };
    }
    if (!promo.applicable_space_types.includes(spaceType)) {
      const typeList = promo.applicable_space_types.join(' and ');
      return {
        valid: false,
        code: upperCode,
        error: 'WRONG_SPACE_TYPE',
        message: `This promo code is only valid for ${typeList} bookings`,
      };
    }
  }

  // Calculate discount amount
  const amount = parseFloat(baseAmount) || 0;
  let discountAmount = 0;

  if (promo.discount_type === 'percentage') {
    discountAmount = amount * (parseFloat(promo.discount_value) / 100);
  } else if (promo.discount_type === 'fixed') {
    discountAmount = Math.min(parseFloat(promo.discount_value), amount);
  }

  // Build success message
  let message;
  if (promo.discount_type === 'percentage') {
    message = `${upperCode} applied -- ${parseFloat(promo.discount_value)}% off!`;
  } else {
    message = `${upperCode} applied -- $${parseFloat(promo.discount_value).toFixed(2)} off!`;
  }

  return {
    valid: true,
    code: upperCode,
    discountType: promo.discount_type,
    discountValue: parseFloat(promo.discount_value),
    discountAmount: discountAmount.toFixed(2),
    message,
  };
}

module.exports = {
  validatePromoCode,
};
