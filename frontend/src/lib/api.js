// In production, the frontend is served at /neondesk and the ALB routes
// /neondesk/api/* to the backend. In local dev, Next.js rewrites proxy /api/*.
const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/neondesk/api';

function getSessionId() {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('neondesk_session_id');
  }
  return null;
}

async function request(method, path, { body, params } = {}) {
  let url = `${API_BASE}${path}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = { 'Content-Type': 'application/json' };
  const sessionId = getSessionId();
  if (sessionId) {
    headers['x-session-id'] = sessionId;
  }

  const config = { method, headers };
  if (body && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(url, config);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.error?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.code = data?.error?.code || 'UNKNOWN_ERROR';
    error.details = data?.error?.details || null;
    throw error;
  }

  return data;
}

// ── Spaces ──────────────────────────────────────────────────────────
export async function fetchSpaces(filters = {}) {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.type) params.type = filters.type;
  if (filters.floor) params.floor = filters.floor;
  if (filters.amenities) params.amenities = filters.amenities;
  if (filters.available_now) params.available_now = filters.available_now;
  if (filters.sort) params.sort = filters.sort;
  return request('GET', '/spaces', { params });
}

export async function fetchSpace(id) {
  return request('GET', `/spaces/${id}`);
}

export async function fetchSpaceAvailability(id, date, week = false) {
  const params = {};
  if (date) params.date = date;
  if (week) params.week = 'true';
  return request('GET', `/spaces/${id}/availability`, { params });
}

// ── Floors ──────────────────────────────────────────────────────────
export async function fetchFloors() {
  return request('GET', '/floors');
}

export async function fetchFloorMap(floorId) {
  return request('GET', `/floors/${floorId}/map`);
}

// ── Bookings ────────────────────────────────────────────────────────
export async function createBooking(data) {
  return request('POST', '/bookings', { body: data });
}

export async function fetchBooking(id) {
  return request('GET', `/bookings/${id}`);
}

export async function cancelBooking(id) {
  return request('PATCH', `/bookings/${id}/cancel`);
}

// ── Sessions ────────────────────────────────────────────────────────
export async function createSession() {
  return request('POST', '/sessions');
}

export async function fetchSession(id) {
  return request('GET', `/sessions/${id}`);
}

export async function fetchSessionBookings(sessionId) {
  return request('GET', `/sessions/${sessionId}/bookings`);
}

// ── Promo Codes ─────────────────────────────────────────────────────
export async function validatePromoCode(code, spaceType, baseAmount) {
  const sessionId = getSessionId();
  return request('POST', '/promo/validate', {
    body: { code, sessionId, spaceType, baseAmount },
  });
}

// ── Admin: Bookings ─────────────────────────────────────────────────
export async function fetchAdminBookings(filters = {}) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.floor) params.floor = filters.floor;
  if (filters.space_type) params.space_type = filters.space_type;
  if (filters.date_from) params.date_from = filters.date_from;
  if (filters.date_to) params.date_to = filters.date_to;
  if (filters.search) params.search = filters.search;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  return request('GET', '/admin/bookings', { params });
}

export async function updateBookingStatus(id, status) {
  return request('PATCH', `/admin/bookings/${id}/status`, {
    body: { status },
  });
}

// ── Admin: Spaces ───────────────────────────────────────────────────
export async function fetchAdminSpaces() {
  return request('GET', '/admin/spaces');
}

export async function updateSpace(id, data) {
  return request('PATCH', `/admin/spaces/${id}`, { body: data });
}

export async function toggleSpaceAvailability(id, isAvailable) {
  return request('PUT', `/admin/spaces/${id}/availability`, {
    body: { isAvailable },
  });
}

export async function fetchAdminSpaceBookings(id) {
  return request('GET', `/admin/spaces/${id}/bookings`);
}

// ── Admin: Analytics ────────────────────────────────────────────────
export async function fetchAdminStats() {
  return request('GET', '/admin/analytics/overview');
}

export async function fetchAnalytics(type) {
  const endpoints = {
    overview: '/admin/analytics/overview',
    'bookings-chart': '/admin/analytics/bookings-chart',
    'revenue-chart': '/admin/analytics/revenue-chart',
    'popular-spaces': '/admin/analytics/popular-spaces',
    'peak-hours': '/admin/analytics/peak-hours',
    'floor-comparison': '/admin/analytics/floor-comparison',
    'space-type-breakdown': '/admin/analytics/space-type-breakdown',
  };
  const path = endpoints[type];
  if (!path) throw new Error(`Unknown analytics type: ${type}`);
  return request('GET', path);
}

// ── Session initialization helper ───────────────────────────────────
export async function ensureSession() {
  let sessionId = getSessionId();
  if (sessionId) {
    try {
      const res = await fetchSession(sessionId);
      if (res?.data && !res.data.isExpired) {
        return sessionId;
      }
    } catch {
      // Session expired or not found, create new one
    }
  }
  const res = await createSession();
  if (res?.data?.id) {
    localStorage.setItem('neondesk_session_id', res.data.id);
    return res.data.id;
  }
  return null;
}
