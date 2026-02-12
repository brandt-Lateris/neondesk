// =============================================================
// NeonDesk -- Utility Helpers
// =============================================================

/**
 * Generate a booking reference in the format ND-YYYYMMDD-XXXX
 * where XXXX is a zero-padded random 4-digit number.
 * @param {Date} [date] - Date to use (defaults to now)
 * @returns {string}
 */
function generateBookingReference(date) {
  const d = date || new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const seq = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `ND-${yyyy}${mm}${dd}-${seq}`;
}

/**
 * Format a number as a currency string with 2 decimal places.
 * @param {number|string} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '0.00';
  return num.toFixed(2);
}

/**
 * Basic email format validation.
 * @param {string} email
 * @returns {boolean}
 */
function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

/**
 * Validate a time slot.
 * - startTime and endTime must be in HH:MM format
 * - Must be in 30-minute increments (minutes = 00 or 30)
 * - Must be within 06:00-22:00 operating hours
 * - endTime must be after startTime
 * - Duration must be between 1 and 8 hours
 *
 * @param {string} startTime - HH:MM format
 * @param {string} endTime - HH:MM format
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTimeSlot(startTime, endTime) {
  const errors = [];
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

  if (!startTime || !timeRegex.test(startTime)) {
    errors.push('startTime must be in HH:MM format');
  }
  if (!endTime || !timeRegex.test(endTime)) {
    errors.push('endTime must be in HH:MM format');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);

  // Check 30-minute increments
  if (startMin !== 0 && startMin !== 30) {
    errors.push('startTime must be in 30-minute increments (00 or 30)');
  }
  if (endMin !== 0 && endMin !== 30) {
    errors.push('endTime must be in 30-minute increments (00 or 30)');
  }

  // Check operating hours (06:00 - 22:00)
  const startTotal = startHour * 60 + startMin;
  const endTotal = endHour * 60 + endMin;

  if (startTotal < 360 || startTotal > 1320) {
    errors.push('startTime must be between 06:00 and 22:00');
  }
  if (endTotal < 360 || endTotal > 1320) {
    errors.push('endTime must be between 06:00 and 22:00');
  }

  // Check endTime > startTime
  if (endTotal <= startTotal) {
    errors.push('endTime must be after startTime');
  }

  // Check duration (1-8 hours)
  const durationMinutes = endTotal - startTotal;
  if (durationMinutes < 60) {
    errors.push('Minimum booking duration is 1 hour');
  }
  if (durationMinutes > 480) {
    errors.push('Maximum booking duration is 8 hours');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Get today's date as YYYY-MM-DD string.
 * @returns {string}
 */
function getTodayDate() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Get tomorrow's date as YYYY-MM-DD string.
 * @returns {string}
 */
function getTomorrowDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

module.exports = {
  generateBookingReference,
  formatCurrency,
  validateEmail,
  validateTimeSlot,
  getTodayDate,
  getTomorrowDate,
};
