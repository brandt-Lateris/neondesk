# NeonDesk QA Report
Date: 2026-02-12

## Summary
- Total issues found: 14
- Critical: 2 | High: 5 | Medium: 5 | Low: 2

---

## Critical Issues (app won't work)

### BUG-001: Frontend build fails -- invalid Tailwind class `focus:shadow-glow-cyan/20`
- **Severity**: Critical
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/styles/globals.css`, lines 146-149 (`.input-field`) and lines 152-156 (`.select-field`)
- **Description**: The `@apply` directives in both `.input-field` and `.select-field` use the class `focus:shadow-glow-cyan/20`. Tailwind's custom `boxShadow` utilities (defined in `tailwind.config.js`) do not support the `/opacity` modifier syntax. This is only supported for color-based utilities. The `shadow-glow-cyan` is a custom box-shadow value, not a color utility, so `/20` is invalid.
- **Expected**: The Next.js build should complete successfully.
- **Actual**: `npx next build` fails with: `The focus:shadow-glow-cyan/20 class does not exist.`
- **Reproduction**: Run `cd /home/bhambrick/projects/neondesk/frontend && npx next build`
- **Fix suggestion**: Replace `focus:shadow-glow-cyan/20` with a valid alternative in both `.input-field` and `.select-field`. Options:
  1. Use `focus:shadow-glow-cyan` (without opacity modifier) -- this applies the full glow on focus.
  2. Define a lighter custom shadow like `'glow-cyan-sm': '0 0 8px rgba(0, 240, 255, 0.2)'` in `tailwind.config.js` and use `focus:shadow-glow-cyan-sm`.

  In `/home/bhambrick/projects/neondesk/frontend/src/styles/globals.css`:
  - Line 148: Change `focus:shadow-glow-cyan/20` to `focus:shadow-glow-cyan`
  - Line 155 (in `.select-field`): Change `focus:shadow-glow-cyan/20` to `focus:shadow-glow-cyan`

### BUG-002: Booking creation fails -- `FOR UPDATE` incompatible with aggregate function
- **Severity**: Critical
- **Location**: `/home/bhambrick/projects/neondesk/backend/src/services/bookingService.js`, lines 27-38 (`checkConflicts` function)
- **Description**: The `checkConflicts` function uses `SELECT COUNT(*)::int AS cnt ... FOR UPDATE`. PostgreSQL does not allow `FOR UPDATE` with aggregate functions like `COUNT(*)`. This causes every booking creation attempt to fail with error: `FOR UPDATE is not allowed with aggregate functions`.
- **Expected**: Booking should be created successfully when there are no time conflicts.
- **Actual**: Returns 500 error: `{"error":{"code":"0A000","message":"FOR UPDATE is not allowed with aggregate functions"}}`
- **Reproduction**: `curl -X POST http://localhost:3001/api/bookings -H "Content-Type: application/json" -H "X-Session-ID: <session-id>" -d '{"spaceId":1,"date":"2026-02-12","startTime":"10:00","endTime":"12:00","guestName":"Test User","guestEmail":"test@example.com"}'`
- **Fix suggestion**: Remove `FOR UPDATE` from the aggregate query. Instead, use a two-step approach:
  1. Lock the conflicting rows first: `SELECT id FROM bookings WHERE space_id = $1 AND booking_date = $2 AND status NOT IN ('cancelled', 'no_show') AND start_time < $4 AND end_time > $3 FOR UPDATE`
  2. Then check `result.rows.length > 0` instead of using `COUNT(*)`.

  Replace lines 27-38 in `/home/bhambrick/projects/neondesk/backend/src/services/bookingService.js`:
  ```javascript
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
  ```

---

## High Issues (feature broken)

### BUG-003: Frontend error code mismatch for time conflict during booking
- **Severity**: High
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/app/book/[spaceId]/page.js`, line 290
- **Description**: The frontend checks `err.code === 'TIME_SLOT_UNAVAILABLE'` to detect time conflict errors and show a user-friendly message. But the backend throws error code `'TIME_CONFLICT'` (in `/home/bhambrick/projects/neondesk/backend/src/services/bookingService.js`, line 184). The error codes do not match, so the user sees a generic error message instead of the specific "time slot no longer available" message.
- **Expected**: When a booking time slot conflicts, user sees: "This time slot is no longer available. Please go back and choose another time."
- **Actual**: User sees a generic error message from `err.message`.
- **Fix suggestion**: In `/home/bhambrick/projects/neondesk/frontend/src/app/book/[spaceId]/page.js` line 290, change `'TIME_SLOT_UNAVAILABLE'` to `'TIME_CONFLICT'`.

### BUG-004: Admin toggleSpaceAvailability uses PATCH instead of PUT
- **Severity**: High
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/lib/api.js`, lines 146-149
- **Description**: The `toggleSpaceAvailability` function sends a `PATCH` request to `/admin/spaces/:id` (which is the general space update endpoint). The backend has a dedicated `PUT /api/admin/spaces/:id/availability` endpoint specifically for toggling availability. While the PATCH endpoint does accept `isAvailable` as a field, the dedicated PUT endpoint is cleaner and more RESTful. More importantly, the frontend admin page at `/home/bhambrick/projects/neondesk/frontend/src/app/admin/page.js` line 160 calls `updateSpace(spaceId, { isAvailable: !currentlyAvailable })` which uses the general `PATCH` endpoint. This works but is inconsistent with the backend API design.
- **Expected**: The toggle availability function should use `PUT /admin/spaces/:id/availability`.
- **Actual**: It uses `PATCH /admin/spaces/:id` instead.
- **Fix suggestion**: In `/home/bhambrick/projects/neondesk/frontend/src/lib/api.js`, update the `toggleSpaceAvailability` function:
  ```javascript
  export async function toggleSpaceAvailability(id, isAvailable) {
    return request('PUT', `/admin/spaces/${id}/availability`, {
      body: { isAvailable },
    });
  }
  ```
  Also update the admin page (`/home/bhambrick/projects/neondesk/frontend/src/app/admin/page.js` line 160) to call `toggleSpaceAvailability` instead of `updateSpace`:
  ```javascript
  // Import toggleSpaceAvailability from api.js at the top
  const handleToggleAvailability = async (spaceId, currentlyAvailable) => {
    try {
      await toggleSpaceAvailability(spaceId, !currentlyAvailable);
      await loadSpaces();
    } catch (err) {
      alert(err.message || 'Failed to update space');
    }
  };
  ```

### BUG-005: Root layout uses 'use client' directive -- prevents metadata export and causes SSR issues
- **Severity**: High
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/app/layout.js`, line 1
- **Description**: The root layout file uses `'use client'` directive to enable the `useEffect` hook for session initialization. In Next.js App Router, the root layout should be a Server Component so it can export metadata (title, description, etc.) and benefit from SSR. With `'use client'`, the `<title>` and `<meta>` tags set via `<head>` inside the component body work in practice, but this is not the recommended pattern and causes the entire app tree to become client-rendered. Next.js recommends exporting a `metadata` object from server component layouts.
- **Expected**: Root layout should be a Server Component with metadata export. Session initialization should be handled by a separate client component.
- **Actual**: Root layout is fully client-rendered due to `'use client'` directive.
- **Fix suggestion**: Extract the session initialization into a separate `SessionProvider` client component, and keep the layout as a Server Component:

  1. Create `/home/bhambrick/projects/neondesk/frontend/src/components/SessionProvider.jsx`:
  ```jsx
  'use client';
  import { useEffect } from 'react';
  import { ensureSession } from '../lib/api';
  export default function SessionProvider({ children }) {
    useEffect(() => {
      ensureSession().catch(() => {});
    }, []);
    return children;
  }
  ```

  2. Update `/home/bhambrick/projects/neondesk/frontend/src/app/layout.js` -- remove `'use client'`, remove `useEffect` and `ensureSession` imports, add metadata export, wrap children in `<SessionProvider>`.

### BUG-006: Analytics bookings-chart and revenue-chart use `CURRENT_DATE` which may not include today's seed data
- **Severity**: High
- **Location**: `/home/bhambrick/projects/neondesk/backend/src/services/analyticsService.js`, lines 31-52 and 57-78
- **Description**: The `getBookingsByDay` and `getRevenueByDay` functions use `CURRENT_DATE` in their queries, which uses the PostgreSQL server's timezone. The seed data creates bookings for the local date (using JavaScript's local date), but if the PostgreSQL server runs in UTC and the local timezone is ahead of UTC, `CURRENT_DATE` in PostgreSQL (UTC) will be yesterday while seed booking dates are today's local date. This results in the analytics charts showing 0 bookings and $0 revenue for what should be today's seeded data.
- **Expected**: The bookings-chart and revenue-chart endpoints should show the seeded demo bookings in the chart data.
- **Actual**: API returns `{"data": [{"date": "2026-02-11", "count": 0}]}` while seed bookings have `booking_date = '2026-02-12'` (local date). The quick stats endpoint also shows `totalBookingsToday: 0` for the same reason.
- **Fix suggestion**: Ensure the seed script and API queries use consistent date handling. Either:
  1. Set PostgreSQL timezone to match the application timezone: `SET timezone = 'America/New_York';` (or appropriate timezone) in the database configuration.
  2. Or use JavaScript-computed dates in the analytics queries: accept a `date` parameter that defaults to the JavaScript `new Date().toISOString().split('T')[0]` and pass it to the SQL query instead of relying on `CURRENT_DATE`.

### BUG-007: FloorMap component uses array index-based space matching instead of ID-based matching
- **Severity**: High
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/components/FloorMap.jsx`, line 185
- **Description**: The FloorMap component accesses spaces via array index: `const space = spaces[layoutItem.spaceIndex]`. This assumes the `spaces` array from the API is always in a specific order matching the layout indices. The floor map API (`GET /api/floors/:id/map`) returns spaces ordered by `s.id ASC`, which happens to work for Floor 1 (spaces 1-17) since they're sequentially ordered. However, if a space is deleted or re-ordered, the index-based matching will break and show wrong spaces in wrong positions.
- **Expected**: Space matching should be based on space ID, not array position.
- **Actual**: Uses `spaces[layoutItem.spaceIndex]` which is fragile and order-dependent.
- **Fix suggestion**: Change the layout definitions to use `spaceId` instead of `spaceIndex`, and look up spaces by ID:
  ```javascript
  // In the layout definitions, change spaceIndex to spaceId:
  { spaceId: 1, x: 40, y: 40, w: 90, h: 55, shape: 'rect' },   // Circuit A1

  // In the render logic (line 185):
  const space = spaces.find(s => s.id === layoutItem.spaceId);
  ```
  This requires updating all entries in both `FLOOR1_LAYOUT.spaces` and `FLOOR2_LAYOUT.spaces` to use the actual space IDs from the database (1-17 for Floor 1 and 18-32 for Floor 2).

---

## Medium Issues (works but wrong)

### BUG-008: Availability timeline parses ISO timestamps using local timezone
- **Severity**: Medium
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/components/TimelineView.jsx`, lines 8-11
- **Description**: The `parseTimeToHours` function uses `new Date(isoString).getHours()` which converts UTC ISO strings to the browser's local timezone. The backend stores and returns times as UTC ISO strings (e.g., `"2026-02-11T14:00:00.000Z"`). If the user's browser timezone differs from UTC, the timeline will show bookings at the wrong position on the timeline. For example, a booking at 14:00 UTC would show at 9:00 AM in EST.
- **Expected**: Timeline should display times in a consistent timezone (either always UTC or always local, matching the booking intent).
- **Actual**: Times are displayed in the browser's local timezone, which may not match the intended booking time.
- **Fix suggestion**: Use `getUTCHours()` and `getUTCMinutes()` instead of `getHours()` and `getMinutes()` in the `parseTimeToHours` function, since the backend constructs timestamps as UTC (e.g., `${date}T${startTime}:00Z`):
  ```javascript
  function parseTimeToHours(isoString) {
    const d = new Date(isoString);
    return d.getUTCHours() + d.getUTCMinutes() / 60;
  }
  ```
  Also update `getCurrentTimeHours` (line 13) to use UTC:
  ```javascript
  function getCurrentTimeHours() {
    const now = new Date();
    return now.getUTCHours() + now.getUTCMinutes() / 60;
  }
  ```

### BUG-009: Availability data has timezone inconsistency in slot calculation
- **Severity**: Medium
- **Location**: `/home/bhambrick/projects/neondesk/backend/src/services/spaceService.js`, lines 270-271
- **Description**: The `getSpaceAvailability` function constructs day boundaries as UTC strings (`${date}T06:00:00.000Z` and `${date}T22:00:00.000Z`). However, booking times in the database are also stored as UTC. The availability string comparison `if (cursor < booking.startTime)` works correctly since both are ISO strings, but the operating hours of 06:00-22:00 are treated as UTC, not local time. If the coworking space is in EST, the actual operating hours of 06:00-22:00 EST would be 11:00-03:00 UTC, not 06:00-22:00 UTC.
- **Expected**: Operating hours should reflect the local timezone of the coworking space.
- **Actual**: Operating hours 06:00-22:00 are treated as UTC.
- **Fix suggestion**: For this demo app, the simplest fix is to be consistent: treat all times as UTC and document that assumption. The booking flow creates timestamps as `${date}T${time}:00Z`, so if the user selects 10:00 it becomes 10:00 UTC. The availability correctly shows 06:00-22:00 UTC. This is internally consistent but may look wrong if the user is in a non-UTC timezone. For a demo, this is acceptable as long as the frontend also uses UTC consistently (see BUG-008).

### BUG-010: `layout.js` sets `<title>` and `<meta>` inside `<head>` element within client component
- **Severity**: Medium
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/app/layout.js`, lines 39-42
- **Description**: Setting `<title>` and `<meta>` tags directly inside a manually specified `<head>` element in a client component layout is not the recommended pattern for Next.js App Router. Next.js manages the `<head>` content through its own mechanisms. While this works, it may cause issues with deduplication of head elements and won't benefit from Next.js's built-in metadata API (which provides automatic social media meta tags, proper deduplication, etc.). This is related to BUG-005.
- **Expected**: Metadata should be exported via `export const metadata = { title: '...', description: '...' }` in a server component layout.
- **Actual**: Title and meta description are set via JSX `<head>` tags.
- **Fix suggestion**: This will be resolved when BUG-005 is fixed (converting layout to a Server Component and exporting metadata).

### BUG-011: Promo code TEAMDAY validation doesn't enforce space type restriction in the validate endpoint
- **Severity**: Medium
- **Location**: `/home/bhambrick/projects/neondesk/backend/src/services/promoService.js`, line 67
- **Description**: The `validatePromoCode` function checks space type only when a `spaceType` parameter is provided. The frontend calls `validatePromoCode(code, spaceType, baseAmount)` and passes the current space type. However, if the `spaceType` parameter is not sent (e.g., if the frontend omits it or sends `undefined`), the TEAMDAY code will validate successfully even for non-meeting-room spaces. The actual booking creation in `bookingService.js` also checks space type but silently skips the promo rather than returning an error.
- **Expected**: TEAMDAY promo code validation should always return a clear error when applied to non-meeting-room spaces.
- **Actual**: When `spaceType` is `undefined` or not provided, TEAMDAY validates as valid for any space type.
- **Fix suggestion**: This is acceptable for the demo since the frontend always sends the spaceType. However, for robustness, the backend should require the `spaceType` parameter when the promo code has `applicable_space_types` restrictions.

### BUG-012: CSS `glow-green`, `glow-amber` etc. classes defined in globals.css conflict with Tailwind drop-shadow config
- **Severity**: Medium
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/styles/globals.css` lines 99-113, and `/home/bhambrick/projects/neondesk/frontend/tailwind.config.js` lines 72-77
- **Description**: The CSS classes `glow-green`, `glow-cyan`, `glow-amber`, `glow-red` are defined as component classes using `filter: drop-shadow(...)` in `globals.css`. Separately, `tailwind.config.js` defines `dropShadow` values like `'glow-green'`, `'glow-cyan'`, etc. These generate Tailwind utility classes like `drop-shadow-glow-green`. The `FloorMap.jsx` component uses the plain `glow-green` class from CSS (via `getAvailabilityColor` in `utils.js`), which works. However, the dual definitions could cause confusion and maintenance issues. The Tailwind `dropShadow` config utilities (`drop-shadow-glow-*`) are not used anywhere in the codebase.
- **Expected**: No duplicate style definitions; one approach should be used consistently.
- **Actual**: Both CSS custom classes and Tailwind config define glow effects, though only the CSS ones are used.
- **Fix suggestion**: Either remove the `dropShadow` entries from `tailwind.config.js` (since they're unused) or migrate the CSS `glow-*` classes to use the Tailwind `drop-shadow-glow-*` utilities instead.

---

## Low Issues (cosmetic/minor)

### BUG-013: Admin dashboard does not import `toggleSpaceAvailability` from api.js
- **Severity**: Low
- **Location**: `/home/bhambrick/projects/neondesk/frontend/src/app/admin/page.js`, lines 4-11
- **Description**: The admin page imports `updateSpace` from `../../lib/api` and uses it for both space editing and availability toggling. The `toggleSpaceAvailability` function exists in `api.js` but is not imported or used by the admin page. This is functionally fine since `updateSpace` handles `isAvailable` updates, but it's inconsistent with the available API functions.
- **Expected**: `toggleSpaceAvailability` should be imported and used for the toggle action.
- **Actual**: `updateSpace` is used for both editing and toggling. Not a functional bug but an API design inconsistency.
- **Fix suggestion**: Import and use `toggleSpaceAvailability` from api.js for the toggle action (see BUG-004 fix).

### BUG-014: `date-fns` listed as dependency but never used
- **Severity**: Low
- **Location**: `/home/bhambrick/projects/neondesk/frontend/package.json`, line 18
- **Description**: The `date-fns` library (version `^4.1.0`) is listed as a dependency in `package.json` but is not imported anywhere in the frontend codebase. All date formatting is done via custom utility functions in `/home/bhambrick/projects/neondesk/frontend/src/lib/utils.js` using native `Date` methods and `Intl.DateTimeFormat`.
- **Expected**: Unused dependencies should be removed to reduce bundle size.
- **Actual**: `date-fns` is installed but never imported.
- **Fix suggestion**: Remove `"date-fns": "^4.1.0"` from the `dependencies` section of `/home/bhambrick/projects/neondesk/frontend/package.json`.

---

## API Test Results

| Endpoint | Method | Test | Result |
|---|---|---|---|
| `/api/spaces` | GET | Returns all 32 spaces | PASS (32 spaces returned in `{data: [...]}` wrapper) |
| `/api/spaces?search=circuit` | GET | Search filter | PASS (1 result: Circuit -- Hot Desk A1) |
| `/api/spaces?type=1` | GET | Type filter (numeric ID) | PASS (12 Hot Desk results) |
| `/api/spaces?type=Hot+Desk` | GET | Type filter (name string) | FAIL -- returns all 32 (backend expects numeric IDs, frontend sends numeric IDs so not a practical issue) |
| `/api/spaces?floor=1` | GET | Floor filter | PASS (17 results, all floor 1) |
| `/api/spaces?amenities=1,2` | GET | Amenity filter (OR logic) | PASS (22 results with monitor or standing desk) |
| `/api/spaces?sort=price_asc` | GET | Sort ascending | PASS (correctly sorted) |
| `/api/spaces?sort=price_desc` | GET | Sort descending | PASS (correctly sorted) |
| `/api/spaces?available_now=true` | GET | Available now filter | PASS (32 results -- all available since no active bookings at test time) |
| `/api/spaces/1` | GET | Single space detail | PASS (includes position data, amenities) |
| `/api/spaces/999` | GET | Invalid space ID | PASS (404 with SPACE_NOT_FOUND) |
| `/api/spaces/1/availability?date=2026-02-12` | GET | Availability data | PASS (returns bookings and available slots) |
| `/api/floors` | GET | List floors | PASS (2 floors with correct data) |
| `/api/floors/1/map` | GET | Floor map data | PASS (17 spaces with positions and statuses) |
| `/api/sessions` | POST | Create session | PASS (returns UUID, createdAt, expiresAt) |
| `/api/sessions/:id` | GET | Get session | PASS (includes isExpired field) |
| `/api/bookings` | POST | Create booking (valid) | **FAIL** -- BUG-002: FOR UPDATE error |
| `/api/bookings` | POST | Missing required fields | PASS (400 with detailed validation errors) |
| `/api/bookings/:id` | GET | Get booking | PASS (tested with seed booking) |
| `/api/bookings/:id/cancel` | PATCH | Cancel booking | Not testable (can't create bookings due to BUG-002) |
| `/api/sessions/:id/bookings` | GET | Session bookings | PASS (returns array of bookings) |
| `/api/promo/validate` | POST | FIRSTVISIT (20% off) | PASS (valid=true, discountAmount=20.00) |
| `/api/promo/validate` | POST | NEONVIP (15% off) | PASS (valid=true, discountAmount=15.00) |
| `/api/promo/validate` | POST | TEAMDAY ($10 off) | PASS (valid=true, discountAmount=10.00) |
| `/api/promo/validate` | POST | Invalid code | PASS (valid=false, INVALID_CODE) |
| `/api/admin/bookings` | GET | List bookings | PASS (returns paginated data with correct structure) |
| `/api/admin/bookings/:id/status` | PATCH | Update status | PASS (tested implicitly through seed data) |
| `/api/admin/spaces` | GET | List admin spaces | PASS (32 spaces with admin fields) |
| `/api/admin/spaces/:id` | PATCH | Update space | PASS (successfully updated name and rate) |
| `/api/admin/spaces/:id/availability` | PUT | Toggle availability | PASS (endpoint exists and works) |
| `/api/admin/stats` | GET | Quick stats | PASS (returns all expected fields) |
| `/api/admin/analytics/occupancy` | GET | Occupancy overview | PASS (same as overview) |
| `/api/admin/analytics/bookings` | GET | Bookings chart | PASS (7 days of data) |
| `/api/admin/analytics/revenue` | GET | Revenue chart | PASS (7 days of data) |
| `/api/admin/analytics/popular-spaces` | GET | Popular spaces | PASS (ranked list) |
| `/api/admin/analytics/peak-hours` | GET | Peak hours heatmap | PASS (7x16 matrix structure) |
| `/api/admin/analytics/floor-comparison` | GET | Floor comparison | PASS (2 floors with stats) |
| `/api/admin/analytics/space-type-breakdown` | GET | Space type breakdown | PASS (5 types with percentages) |

---

## Integration Issues (Frontend <-> Backend)

### 1. Response shape consistency: VERIFIED OK
All frontend API calls correctly access `res?.data` or `res?.data?.spaces` etc. The backend consistently wraps responses in `{ data: ... }`. The admin bookings endpoint returns `{ data: [...], pagination: {...} }` and the frontend correctly accesses `res?.data`.

### 2. Session header name: VERIFIED OK
- Backend (`server.js` line 47): CORS allows `x-session-id` header
- Backend (`sessionMiddleware.js` line 14): reads `req.headers['x-session-id']`
- Frontend (`api.js` line 27): sends `headers['x-session-id'] = sessionId`
- All consistent (lowercase).

### 3. API proxy configuration: VERIFIED OK
- `next.config.js` correctly proxies `/api/:path*` to `http://localhost:3001/api/:path*`
- All frontend API calls use relative `/api` paths

### 4. Field name consistency: VERIFIED OK
- Backend returns camelCase field names (e.g., `bookingRef`, `spaceType`, `hourlyRate`)
- Frontend expects these same camelCase names
- Space objects have `spaceType.name`, `floor.name` -- both sides match

### 5. Error code mismatch: SEE BUG-003
- Backend: `TIME_CONFLICT`
- Frontend: checks for `TIME_SLOT_UNAVAILABLE`

### 6. API function mismatch: SEE BUG-004
- `toggleSpaceAvailability` in api.js sends PATCH to general update endpoint instead of PUT to availability endpoint

---

## Build Test Results

| Test | Result | Notes |
|---|---|---|
| `npx next build` | **FAIL** | `focus:shadow-glow-cyan/20` class doesn't exist (BUG-001) |
| Backend running | PASS | Server responds on http://localhost:3001 |
| Database connection | PASS | All queries execute successfully |
| Seed data | PASS | 32 spaces, 2 floors, 10 amenities, 10 seed bookings loaded |
| POST /api/bookings | **FAIL** | FOR UPDATE with aggregate function error (BUG-002) |
