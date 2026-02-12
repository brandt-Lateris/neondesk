# NeonDesk -- Master Requirements Document

> Single source of truth for all development agents.
> Generated from the project brief on 2026-02-11.

---

## 1. Project Overview

| Field | Value |
|---|---|
| **App Name** | NeonDesk |
| **Tagline** | Co-Working Space Booking & Management |
| **Type** | Demo / showcase application |
| **Purpose** | A fully functional co-working space booking system for a single two-floor facility. Designed to be demoed to clients or stakeholders in a live 15-minute session. Think WeWork-meets-Desana quality UI. |
| **Key Constraint 1 -- Ephemeral Data** | All guest-generated data (sessions, bookings, add-ons, promo usage) is tied to anonymous guest sessions that expire 2 hours after creation. A background cleanup job purges expired data every 15 minutes. Seed data (floors, spaces, amenities, promo codes) is persistent. |
| **Key Constraint 2 -- No Authentication** | Customer side uses anonymous guest sessions (auto-created on first visit, stored as a cookie/localStorage token). Admin side (`/admin`) is open access with no login. |
| **Key Constraint 3 -- No Real Payments** | The checkout step shows a realistic payment form (card number, expiry, CVV) but performs zero validation beyond field presence. Any input is accepted. |
| **Key Constraint 4 -- Demo-Ready Polish** | The UI must look and feel like a real commercial product: dark-mode neon aesthetic, smooth animations, responsive customer experience, chart-heavy admin dashboard. |

---

## 2. User Stories & Acceptance Criteria

### 2.1 Customer-Facing User Stories

#### US-C1: Browse Spaces

> *As a visitor, I want to browse all available co-working spaces so that I can find one that meets my needs.*

| # | Acceptance Criteria |
|---|---|
| AC1 | A grid/list of 30-35 spaces is displayed, each showing name, type, floor, capacity, hourly rate, amenity badges, and availability status. |
| AC2 | Real-time search filters spaces by name, type, or amenity keyword as the user types. |
| AC3 | Multi-select amenity filter shows spaces matching ANY selected amenity. |
| AC4 | Type filter (Hot Desk, Dedicated Desk, Phone Booth, Meeting Room, Private Office) narrows results. |
| AC5 | Floor filter (Floor 1, Floor 2) narrows results. |
| AC6 | Sort dropdown supports: price low-to-high, price high-to-low, capacity, and name (A-Z). |
| AC7 | "Available Now" toggle shows only spaces with no current active booking. |
| AC8 | Filters, search, and sort can be combined simultaneously. |
| AC9 | Empty state is shown when no spaces match the active filters. |

#### US-C2: Use Interactive Floor Map

> *As a visitor, I want to see an interactive floor map so that I can visualize where spaces are located and their real-time availability.*

| # | Acceptance Criteria |
|---|---|
| AC1 | Two floor maps are accessible via tabs: Floor 1 "The Grid" and Floor 2 "The Vault". |
| AC2 | Each space is rendered as a clickable SVG shape (rectangles for desks/offices, rounded shapes for phone booths). |
| AC3 | Spaces are color-coded: neon green = available, neon amber/orange = booked but available within 2 hours, dim red = occupied. |
| AC4 | Hovering a space shows a tooltip with: name, type, price/hr, capacity, and next available time. |
| AC5 | Clicking an available space opens the booking flow for that space. |
| AC6 | Spaces marked "Under Maintenance" by admin are greyed out with a maintenance icon and are not clickable for booking. |
| AC7 | On mobile (< 768px), the SVG map is replaced by a simplified list view with status indicators. An option to view the full map in landscape is provided. |
| AC8 | Map updates availability status via polling (every 15 seconds) or WebSocket. |

#### US-C3: View Availability Timeline

> *As a visitor, I want to view a space's availability on a timeline so that I can find an open time slot.*

| # | Acceptance Criteria |
|---|---|
| AC1 | Selecting a space (from browse list or floor map) opens a timeline/calendar view. |
| AC2 | **Day view (default)**: horizontal timeline from 06:00 to 22:00 showing booked blocks (red/amber) and available slots (green/open). |
| AC3 | **Week view**: 7-day grid showing daily availability patterns. |
| AC4 | A vertical marker line indicates the current time. |
| AC5 | Users can navigate between days using previous/next arrows and a date picker. |
| AC6 | Booked slots display "Booked" with no guest details. |
| AC7 | Clicking an available time block pre-fills the booking flow with that space and time. |

#### US-C4: Book a Space (3-Step Flow)

> *As a visitor, I want to complete a booking through a guided 3-step process so that I can reserve a space with all my preferences.*

| # | Acceptance Criteria |
|---|---|
| AC1 | **Step 1 -- Configure**: Space name/details shown (read-only). Date picker, start time, end time selectors (30-min increments, min 1 hr, max 8 hrs). Running price calculation updates live. Add-on checkboxes available. Special requests text field. |
| AC2 | **Step 2 -- Guest Details**: Name (required), email (required, format-validated), phone (optional), company (optional), "How did you hear about us?" dropdown. |
| AC3 | **Step 3 -- Review & Confirm**: Full summary displayed. Promo code field with inline success/error and recalculated total. Simulated payment form (card number, expiry, CVV -- display only). "Confirm Booking" button. |
| AC4 | Add-ons are contextual: "AV equipment setup" only shown for meeting rooms; "Extra monitor" only shown for desk types. "Catering package" and "Parking pass" shown for all. |
| AC5 | Double-booking is prevented: if the time slot becomes unavailable before confirmation, the user sees an error and is prompted to choose another time. |
| AC6 | A guest session is auto-created (if one doesn't exist) when the user begins the booking flow. |
| AC7 | Progress indicator (stepper) at the top shows current step. User can navigate back to previous steps. |

#### US-C5: View Booking Confirmation

> *As a visitor, I want to see a confirmation page after booking so that I know my reservation is confirmed and can track its status.*

| # | Acceptance Criteria |
|---|---|
| AC1 | Booking reference number displayed (format: `ND-YYYYMMDD-NNNN`). |
| AC2 | Full booking details shown in receipt format: space, date, time, duration, base price, add-ons, promo discount (if applied), total. |
| AC3 | Live booking status tracker displayed as a horizontal stepper: Confirmed -> Checked In -> In Progress -> Completed. |
| AC4 | Status updates via polling every 15 seconds (or WebSocket). |
| AC5 | "View My Bookings" link navigates to the My Bookings page. |
| AC6 | "Book Another Space" CTA navigates back to the browse page. |

#### US-C6: Manage My Bookings

> *As a visitor, I want to view and manage all my bookings for this session so that I can cancel or review them.*

| # | Acceptance Criteria |
|---|---|
| AC1 | All bookings for the current guest session are listed with: space name, date, time, status (stepper), and booking reference. |
| AC2 | Upcoming bookings (status = Confirmed) have a "Cancel" button. |
| AC3 | Cancelling requires a confirmation prompt ("Are you sure?"). |
| AC4 | Cancelled bookings show a "Cancelled" status badge. |
| AC5 | Empty state message displayed if no bookings exist ("You haven't made any bookings yet."). |
| AC6 | Bookings are sorted by start time (soonest first). |

---

### 2.2 Admin User Stories

#### US-A1: Manage Live Bookings

> *As an admin, I want to see a real-time feed of all bookings and manage their statuses so that I can run the co-working facility.*

| # | Acceptance Criteria |
|---|---|
| AC1 | All current and upcoming bookings displayed in a table/list ordered by start time. |
| AC2 | Each entry shows: booking reference, guest name, space name, floor, date/time, duration, total price, current status. |
| AC3 | Status can be updated via dropdown or button group: Confirmed -> Checked In -> In Progress -> Completed. Cancelled and No Show available at any stage. |
| AC4 | Status updates are reflected on the customer's booking tracker in near-real-time (within 15 seconds). |
| AC5 | Color-coded status badges for quick scanning. |
| AC6 | Filter by: status, floor, space type, date range. |
| AC7 | Search by booking reference or guest name. |
| AC8 | Feed auto-refreshes via polling every 15 seconds. |

#### US-A2: Manage Spaces

> *As an admin, I want to manage space details and availability so that I can take spaces offline or update their information.*

| # | Acceptance Criteria |
|---|---|
| AC1 | All spaces listed with current details (name, type, floor, capacity, rate, amenities, status). |
| AC2 | Admin can toggle a space to "Under Maintenance" or "Temporarily Unavailable" -- this immediately removes it from customer-facing booking options and greys it out on the floor map. |
| AC3 | Admin can edit space details: name, price, amenities (multi-select), capacity. Changes reflected immediately on customer side. |
| AC4 | A mini-timeline of upcoming bookings is visible for each space. |
| AC5 | Toggling a space to maintenance does NOT cancel existing bookings -- those proceed as normal. |

#### US-A3: View Analytics Dashboard

> *As an admin, I want to see usage analytics so that I can understand how the space is being used and make operational decisions.*

| # | Acceptance Criteria |
|---|---|
| AC1 | **Occupancy rate**: gauge or donut chart showing the current percentage of spaces occupied. |
| AC2 | **Bookings today/this week**: bar chart showing booking counts by day. |
| AC3 | **Revenue today/this week**: line chart showing revenue over time. |
| AC4 | **Popular spaces**: ranked list or horizontal bar chart of the most-booked spaces. |
| AC5 | **Peak hours heatmap**: grid/heatmap showing booking density by hour-of-day vs. day-of-week. |
| AC6 | **Floor comparison**: side-by-side stats for Floor 1 vs Floor 2 (occupancy, revenue, avg booking duration). |
| AC7 | **Space type breakdown**: pie or donut chart showing bookings by space type. |
| AC8 | All analytics reflect only non-expired session data. |
| AC9 | "Refresh" button and "Last updated" timestamp are present. |
| AC10 | Charts animate smoothly on load. |

#### US-A4: View Quick Stats Bar

> *As an admin, I want to see key metrics at a glance when I open the dashboard.*

| # | Acceptance Criteria |
|---|---|
| AC1 | A row of metric cards at the top of the admin dashboard. |
| AC2 | Metrics: Active bookings right now, Total bookings today, Revenue today, Current occupancy rate (%), Average booking duration. |
| AC3 | Data updates on page load and on manual refresh. |

---

## 3. Functional Requirements

### 3.1 Customer-Facing

#### 3.1.1 Space Browsing

- **Space Cards**: Each space is displayed as a card containing: space name, space type badge, floor badge, capacity (person icon + count), hourly rate (prominently displayed), amenity icons/badges, and a real-time availability indicator (green dot = available, amber dot = upcoming booking within 2 hrs, red dot = occupied).
- **Search**: A search input field performs real-time client-side filtering as the user types. Matches against space name, space type, and amenity names. Minimum 0-character debounce (instant).
- **Amenity Filtering**: A multi-select dropdown or chip-based selector listing all 10 amenities. Selecting multiple amenities uses OR logic (space shown if it has ANY of the selected amenities).
- **Type Filtering**: Dropdown or button group for the 5 space types. Supports multi-select OR logic.
- **Floor Filtering**: Toggle or dropdown for Floor 1 / Floor 2 / All.
- **Sort**: Dropdown with options: "Price: Low to High", "Price: High to Low", "Capacity", "Name (A-Z)".
- **Available Now Toggle**: A switch/toggle that filters to only spaces with no current booking (i.e., current time does not fall within any active booking's start-end range for that space).
- **Responsive Layout**: Cards displayed in a grid (3 columns desktop, 2 columns tablet, 1 column mobile).

#### 3.1.2 Interactive Floor Map

- **Technology**: SVG rendered inline in a React component. Each space is a `<rect>`, `<circle>`, or `<path>` element with a unique `data-space-id` attribute.
- **Layout**: Schematic/diagrammatic -- not architecturally accurate. Spaces arranged in logical groupings by type. Corridors/common areas shown as background shapes. Labels on each space.
- **Color Coding**:
  - Available: stroke and fill glow in neon green (#39ff14), with a CSS `filter: drop-shadow` for glow effect.
  - Upcoming (available within 2 hrs): stroke and fill in neon amber (#ff9f1c) with glow.
  - Occupied: fill in muted red (#ff3366) with reduced opacity, no glow.
  - Maintenance: fill in dark grey (#2a2a3a), dashed stroke, maintenance icon overlay.
- **Tooltip**: On hover, a floating tooltip (positioned near cursor) displays: space name, type, `$XX/hr`, capacity, "Available now" or "Next available: HH:MM".
- **Click Action**: Clicking an available or upcoming space navigates to the availability timeline for that space. Clicking an occupied space shows the tooltip only (no navigation) or navigates to the timeline so the user can find another slot.
- **Floor Tabs**: Two tabs at the top of the map component: "Floor 1 -- The Grid" and "Floor 2 -- The Vault". Active tab is underlined with neon cyan.
- **Responsive**: Below 768px viewport width, replace the SVG map with a vertical list of spaces grouped by area, each with a colored status dot and key info. Provide a "View Full Map" button that opens a full-screen landscape-oriented overlay with the SVG map.
- **Real-Time Updates**: Poll the backend every 15 seconds for updated space statuses. Animate transitions when a space changes status (e.g., fade from green to red over 300ms).

#### 3.1.3 Calendar / Timeline Availability View

- **Day View (Default)**:
  - Horizontal bar spanning 06:00 -- 22:00 (16-hour operating window).
  - Each hour is a labeled column.
  - Booked time blocks rendered as solid colored segments (red/amber) with "Booked" text.
  - Available time blocks are open/green-tinted and are clickable.
  - A vertical red line indicates current time, labeled with the current time value.
  - Clicking an available block opens the booking flow with the space and approximate time pre-filled.
- **Week View**:
  - 7-column grid (Mon-Sun or starting from current day).
  - Each cell shows a miniature availability bar for that day (color-coded summary).
  - Clicking a day switches to the day view for that date.
- **Navigation**: Left/right arrows to move between days/weeks. A date picker for jumping to a specific date.
- **Header**: Space name, type, floor, capacity, and rate displayed above the timeline.

#### 3.1.4 Booking Flow (3 Steps)

**Step 1 -- Configure Booking**

| Field | Type | Validation | Notes |
|---|---|---|---|
| Space (read-only) | Display | -- | Shows space name, type, floor, capacity, rate |
| Date | Date picker | Must be today or future; max 14 days ahead | Pre-filled if arrived from timeline |
| Start Time | Time select (30-min increments) | Must be within 06:00--22:00; must be in the future if date is today | Dropdown or time picker |
| End Time | Time select (30-min increments) | Must be after start time; min 1 hr gap; max 8 hr gap; must be within 06:00--22:00 | Auto-set to start + 1hr by default |
| Running Price | Display | -- | `hours x hourly_rate` + add-on costs, updated live |
| Add-on: Catering | Checkbox | -- | +$15 flat; available for all space types |
| Add-on: AV Equipment | Checkbox | -- | +$25 flat; only shown for Meeting Room and Event Space |
| Add-on: Extra Monitor | Checkbox | -- | +$10 flat; only shown for Hot Desk, Dedicated Desk |
| Add-on: Parking Pass | Checkbox | -- | +$8 flat; available for all space types |
| Special Requests | Textarea | Max 500 chars | Optional free-text |

- **Price Calculation**: `total = (duration_hours * hourly_rate) + sum(selected_addon_prices)`
- **Conflict Check**: Before proceeding to Step 2, an API call checks if the selected time slot is still available. If not, show an inline error: "This time slot is no longer available. Please choose another time."

**Step 2 -- Guest Details**

| Field | Type | Validation | Notes |
|---|---|---|---|
| Name | Text input | Required; min 2 chars | |
| Email | Email input | Required; valid email format (regex) | No real email sent |
| Phone | Tel input | Optional; if provided, must be 7-15 digits | |
| Company | Text input | Optional | |
| How did you hear about us? | Dropdown | Optional | Options: Word of mouth, Social media, Google, Referral, Other |

- **Session Handling**: If no guest session exists, one is created at this step (or at the start of the booking flow). The session ID is stored in a cookie (or localStorage) and sent with subsequent API calls.

**Step 3 -- Review & Confirm**

- **Booking Summary**: Space name, date, start time, end time, duration, base price, each add-on with price, subtotal, promo discount (if any), final total.
- **Promo Code**:
  - Text input + "Apply" button.
  - On apply, call the API to validate the code.
  - Valid: show green success message ("FIRSTVISIT applied -- 20% off!"), recalculate and display the new total, show the discount line item.
  - Invalid: show red error message ("Invalid promo code").
  - Already used (in this session): show error ("This promo code has already been used").
  - `TEAMDAY` only valid for Meeting Room / Event Space bookings -- show error if applied to other types.
  - Only one promo code per booking.
- **Simulated Payment Form**:
  - Card Number: text input, placeholder "4242 4242 4242 4242".
  - Expiry: text input, placeholder "MM/YY".
  - CVV: text input, placeholder "123".
  - All three fields required (non-empty), but no format validation. Any input accepted.
- **Confirm Button**: On click, submit the booking to the API. Show a loading spinner during submission. On success, navigate to the confirmation page.

**After Confirmation**

- Booking reference generated server-side in format `ND-YYYYMMDD-NNNN` where NNNN is a zero-padded sequential number for that day.
- Confirmation page displays all details in a clean receipt-style layout.
- Status tracker stepper is shown: **Confirmed** (active) -> Checked In -> In Progress -> Completed.
- Status polls every 15 seconds for updates.
- Two CTAs: "View My Bookings" and "Book Another Space".

#### 3.1.5 My Bookings Page

- Fetches all bookings for the current guest session from the API.
- Displays as a list/card layout, sorted by start time ascending.
- Each booking shows: booking reference, space name, date, start time -- end time, total price, status stepper.
- **Cancel Action**: Available only for bookings with status "Confirmed" (not yet checked in). Clicking "Cancel" shows a confirmation dialog. On confirm, API call sets status to "Cancelled" and the space becomes available again.
- **Status Display**: Same horizontal stepper as the confirmation page, with the current status highlighted.
- **Empty State**: If no bookings, show: "You haven't made any bookings yet. Browse available spaces to get started!" with a link to the browse page.

---

### 3.2 Admin Dashboard

Accessible at `/admin`. Desktop-optimized layout (no mobile responsive requirement).

#### 3.2.1 Live Bookings Feed

- **Table View**: Columns: Booking Ref, Guest Name, Space, Floor, Date, Time, Duration, Total, Status, Actions.
- **Status Management**: Each row has a status control (dropdown or segmented buttons) allowing transitions:
  - Forward flow: Confirmed -> Checked In -> In Progress -> Completed.
  - Any-time overrides: Cancelled, No Show (available from any status).
  - Status changes are persisted via API call and reflected on the customer side via polling.
- **Color-Coded Status Badges**:
  - Confirmed: neon cyan (#00f0ff)
  - Checked In: neon green (#39ff14)
  - In Progress: neon amber (#ff9f1c)
  - Completed: muted green (#2a9d4a)
  - Cancelled: muted red (#ff3366)
  - No Show: grey (#6b7280)
- **Filters**: Status dropdown (multi-select), Floor dropdown, Space Type dropdown, Date range picker.
- **Search**: Text input searching booking reference and guest name.
- **Auto-Refresh**: Poll every 15 seconds for new/updated bookings.
- **Pagination or Scroll**: If many bookings, support paginated view or infinite scroll.

#### 3.2.2 Space Management

- **Space Table/List**: All 30-35 spaces with columns: Name, Type, Floor, Capacity, Rate, Status, Amenities, Actions.
- **Toggle Availability**: A toggle switch per space for "Available" / "Under Maintenance". When toggled to maintenance:
  - Space is immediately greyed out on the customer floor map.
  - Space is removed from customer search results (or shown as unavailable).
  - Existing bookings for that space are NOT affected.
- **Edit Space**: Click an "Edit" button or row to open an edit modal/drawer with fields: Name, Hourly Rate, Capacity, Amenities (multi-select checklist). Save persists changes via API.
- **Mini-Timeline**: Each space row can be expanded or has a detail view showing upcoming bookings for the next 24 hours as a compact horizontal timeline.

#### 3.2.3 Analytics Dashboard

All analytics reflect only data from non-expired guest sessions.

- **Occupancy Gauge**: A large donut/gauge chart showing `(spaces_currently_occupied / total_available_spaces) * 100`. Centered number displays the percentage.
- **Bookings Chart**: Bar chart, X-axis = days (last 7 days), Y-axis = booking count. Bars colored neon cyan.
- **Revenue Chart**: Line chart, X-axis = days (last 7 days), Y-axis = revenue ($). Line colored neon cyan, area fill with gradient.
- **Popular Spaces**: Horizontal bar chart or ranked list showing top 10 most-booked spaces by count. Bars colored with gradient.
- **Peak Hours Heatmap**: 7 rows (days of week) x 16 columns (06:00--22:00 hours). Cell color intensity reflects booking density. Color scale: dark (no bookings) to neon cyan (peak).
- **Floor Comparison**: Two side-by-side stat cards for Floor 1 and Floor 2, each showing: occupancy %, total revenue, total bookings, average booking duration.
- **Space Type Breakdown**: Pie or donut chart showing booking distribution across the 5 space types (plus Event Space if applicable). Slices use the neon palette.
- **Refresh**: A "Refresh Data" button re-fetches all analytics. "Last updated: HH:MM:SS" timestamp displayed.
- **Chart Animations**: Charts animate on initial render (bars grow, line draws, donut fills).

#### 3.2.4 Quick Stats Bar

A row of 5 metric cards displayed at the top of the admin dashboard:

| Metric | Calculation | Display |
|---|---|---|
| Active Bookings Now | Count of bookings where current time is between start_time and end_time AND status is "Checked In" or "In Progress" | Large number |
| Total Bookings Today | Count of bookings with date = today (all statuses except Cancelled) | Large number |
| Revenue Today | Sum of total_price for today's bookings (all statuses except Cancelled) | Dollar amount |
| Occupancy Rate | (Active bookings now / total available spaces) * 100 | Percentage with gauge |
| Avg Booking Duration | Average of (end_time - start_time) for today's bookings | Hours and minutes |

---

## 4. Non-Functional Requirements

### 4.1 Performance

| Requirement | Target |
|---|---|
| Initial page load (customer browse) | < 2 seconds on broadband |
| API response time (standard CRUD) | < 200ms |
| API response time (analytics aggregation) | < 500ms |
| Floor map render | < 1 second after data load |
| Polling interval | 15 seconds for real-time updates |
| Booking conflict check | < 300ms |
| Database cleanup job | Complete within 5 seconds per run |

### 4.2 Responsive Design

| Context | Requirement |
|---|---|
| Customer pages -- Desktop (>= 1024px) | Full experience with grid layouts, SVG floor map, side panels |
| Customer pages -- Tablet (768px -- 1023px) | 2-column grids, SVG map with reduced detail or list fallback |
| Customer pages -- Mobile (< 768px) | Single column, list view instead of SVG map, stacked booking steps, touch-friendly controls (min 44px tap targets) |
| Admin dashboard | Desktop-only (>= 1024px). May show a "Please use a desktop browser" message on smaller screens |

### 4.3 Real-Time Updates

- **Method**: HTTP polling every 15 seconds (preferred for simplicity). WebSocket is acceptable but not required.
- **Scope**: Floor map availability, booking status tracker (customer side), live bookings feed (admin side), quick stats bar (admin side).
- **Behavior**: When polled data differs from current state, update the UI with a smooth transition (no full-page reload). Status badge color changes should animate.

### 4.4 Browser Support

- Chrome (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Edge (latest 2 versions)

### 4.5 Accessibility (Best Effort)

- Semantic HTML elements
- ARIA labels on interactive SVG elements
- Keyboard navigation for the booking flow
- Sufficient color contrast for text (noting that neon-on-dark generally provides good contrast)

---

## 5. Technical Stack

| Layer | Technology | Notes |
|---|---|---|
| **Frontend Framework** | Next.js (App Router) | React-based, server-side rendering for initial load |
| **Styling** | Tailwind CSS | Utility-first; custom theme for neon dark palette |
| **Charts** | Recharts | React-native charting library; supports all chart types needed |
| **Backend** | Express.js (Node.js) | RESTful API server |
| **Database** | PostgreSQL | Relational; supports complex queries for analytics |
| **ORM / Query Builder** | Raw SQL with `pg` driver, or Knex.js | Keep it simple; no heavy ORM needed |
| **Background Jobs** | `node-cron` or `setInterval` | For the 15-minute cleanup job |
| **State Management (Frontend)** | React Context + hooks, or Zustand | For guest session, booking flow state, and filter state |
| **HTTP Client (Frontend)** | `fetch` API or Axios | For API calls |
| **Authentication** | None | Guest sessions use a UUID token in cookie/localStorage |
| **Deployment** | Local development (npm run dev) | No production deployment in scope |
| **Package Manager** | npm | |
| **Node Version** | >= 18 | For native fetch and modern ES features |

---

## 6. Database Requirements

### 6.1 Entity-Relationship Overview

```
floors 1---* spaces
space_types 1---* spaces
spaces *---* amenities (via space_amenities)
spaces 1---* bookings
guest_sessions 1---* bookings
bookings *---* addon_types (via booking_addons)
bookings 1---* promo_usage
promo_codes 1---* promo_usage
```

### 6.2 Table Definitions

#### `floors`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Display name ("The Grid", "The Vault") |
| description | TEXT | | Floor description |
| floor_number | INTEGER | NOT NULL, UNIQUE | Physical floor number (1, 2) |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | |

#### `space_types`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| name | VARCHAR(50) | NOT NULL, UNIQUE | "Hot Desk", "Dedicated Desk", "Phone Booth", "Meeting Room", "Private Office", "Event Space" |
| description | TEXT | | |
| icon | VARCHAR(50) | | Icon identifier for UI rendering |

#### `spaces`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| name | VARCHAR(100) | NOT NULL | Unique display name |
| floor_id | INTEGER | NOT NULL, FK -> floors(id) | |
| space_type_id | INTEGER | NOT NULL, FK -> space_types(id) | |
| capacity | INTEGER | NOT NULL, CHECK (>= 1 AND <= 20) | Max occupants |
| hourly_rate | DECIMAL(8,2) | NOT NULL | Price per hour in USD |
| is_available | BOOLEAN | DEFAULT TRUE | FALSE = under maintenance / temporarily unavailable |
| position_x | FLOAT | | X coordinate on floor map SVG |
| position_y | FLOAT | | Y coordinate on floor map SVG |
| width | FLOAT | | Width on floor map SVG |
| height | FLOAT | | Height on floor map SVG |
| shape | VARCHAR(20) | DEFAULT 'rect' | SVG shape: 'rect', 'circle', 'roundedRect' |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | |

#### `amenities`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Amenity display name |
| icon | VARCHAR(50) | | Icon identifier (e.g., "monitor", "standing-desk") |

#### `space_amenities` (junction table)

| Column | Type | Constraints | Description |
|---|---|---|---|
| space_id | INTEGER | FK -> spaces(id) ON DELETE CASCADE | |
| amenity_id | INTEGER | FK -> amenities(id) ON DELETE CASCADE | |
| | | PRIMARY KEY (space_id, amenity_id) | Composite PK |

#### `guest_sessions`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Session token |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | |
| expires_at | TIMESTAMPTZ | NOT NULL | created_at + 2 hours |

- **TTL**: `expires_at = created_at + INTERVAL '2 hours'`
- **Cleanup**: The background job deletes rows where `expires_at < NOW()`. Cascade deletion removes all associated bookings, booking_addons, and promo_usage.

#### `bookings`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| booking_ref | VARCHAR(20) | NOT NULL, UNIQUE | Format: ND-YYYYMMDD-NNNN |
| guest_session_id | UUID | NOT NULL, FK -> guest_sessions(id) ON DELETE CASCADE | |
| space_id | INTEGER | NOT NULL, FK -> spaces(id) | |
| booking_date | DATE | NOT NULL | |
| start_time | TIMESTAMPTZ | NOT NULL | |
| end_time | TIMESTAMPTZ | NOT NULL | |
| duration_hours | DECIMAL(4,2) | NOT NULL | Computed: (end - start) in hours |
| base_price | DECIMAL(8,2) | NOT NULL | duration * hourly_rate at time of booking |
| addon_total | DECIMAL(8,2) | DEFAULT 0 | Sum of add-on prices |
| discount_amount | DECIMAL(8,2) | DEFAULT 0 | Promo code discount |
| total_price | DECIMAL(8,2) | NOT NULL | base_price + addon_total - discount_amount |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'confirmed' | One of: confirmed, checked_in, in_progress, completed, cancelled, no_show |
| guest_name | VARCHAR(100) | NOT NULL | |
| guest_email | VARCHAR(200) | NOT NULL | |
| guest_phone | VARCHAR(20) | | |
| guest_company | VARCHAR(100) | | |
| referral_source | VARCHAR(50) | | "Word of mouth", "Social media", etc. |
| special_requests | TEXT | | |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | |

- **Constraint**: CHECK (end_time > start_time)
- **Constraint**: CHECK (status IN ('confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'))
- **Index**: (space_id, booking_date, start_time, end_time) for availability/conflict checks
- **Index**: (guest_session_id) for session-based lookups
- **Index**: (booking_ref) for reference lookups

#### `addon_types`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| name | VARCHAR(100) | NOT NULL, UNIQUE | "Catering package", "AV equipment setup", "Extra monitor", "Parking pass" |
| price | DECIMAL(8,2) | NOT NULL | Fixed price per booking |
| applicable_space_types | TEXT[] | | Array of space type names this add-on applies to; NULL = all types |
| description | TEXT | | |

#### `booking_addons` (junction table)

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| booking_id | INTEGER | NOT NULL, FK -> bookings(id) ON DELETE CASCADE | |
| addon_type_id | INTEGER | NOT NULL, FK -> addon_types(id) | |
| price | DECIMAL(8,2) | NOT NULL | Price at time of booking (snapshot) |

#### `promo_codes`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| code | VARCHAR(50) | NOT NULL, UNIQUE | Uppercase code string |
| discount_type | VARCHAR(20) | NOT NULL | "percentage" or "fixed" |
| discount_value | DECIMAL(8,2) | NOT NULL | Percentage (0-100) or fixed dollar amount |
| applicable_space_types | TEXT[] | | Array of space type names; NULL = all types |
| is_active | BOOLEAN | DEFAULT TRUE | |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | |

#### `promo_usage`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | SERIAL | PRIMARY KEY | |
| promo_code_id | INTEGER | NOT NULL, FK -> promo_codes(id) | |
| booking_id | INTEGER | NOT NULL, FK -> bookings(id) ON DELETE CASCADE | |
| guest_session_id | UUID | NOT NULL, FK -> guest_sessions(id) ON DELETE CASCADE | |
| discount_applied | DECIMAL(8,2) | NOT NULL | Actual discount amount applied |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | |

- **Unique Constraint**: (promo_code_id, guest_session_id) -- one use per promo code per session.

### 6.3 Data Lifecycle

| Rule | Detail |
|---|---|
| Session TTL | 2 hours from creation |
| Cleanup interval | Every 15 minutes |
| Cleanup query | `DELETE FROM guest_sessions WHERE expires_at < NOW()` |
| Cascade behavior | Deleting a guest_session cascades to: bookings -> booking_addons, bookings -> promo_usage |
| Persistent data | floors, space_types, spaces, amenities, space_amenities, addon_types, promo_codes -- never auto-deleted |
| Analytics scope | All analytics queries filter to bookings whose guest_session_id still exists (i.e., non-expired) |

### 6.4 Double-Booking Prevention

Use a database-level check when inserting a booking:

```sql
SELECT COUNT(*) FROM bookings
WHERE space_id = $1
  AND booking_date = $2
  AND status NOT IN ('cancelled', 'no_show')
  AND start_time < $4  -- proposed end_time
  AND end_time > $3    -- proposed start_time
```

If count > 0, reject the booking with a 409 Conflict response. Consider wrapping the check + insert in a transaction with row-level locking (`SELECT ... FOR UPDATE`) to prevent race conditions.

---

## 7. API Endpoints Required

Base URL: `/api`

### 7.1 Spaces

| Method | Path | Description |
|---|---|---|
| GET | `/api/spaces` | List all spaces. Supports query params: `search`, `type`, `floor`, `amenities` (comma-separated IDs), `available_now` (boolean), `sort` (price_asc, price_desc, capacity, name). Returns spaces with their amenities, type, floor, and current availability status. |
| GET | `/api/spaces/:id` | Get a single space with full details including amenities, type, and floor info. |
| GET | `/api/spaces/:id/availability` | Get availability for a space. Query params: `date` (YYYY-MM-DD), `week` (boolean -- if true, return 7 days starting from date). Returns booked time blocks and available slots. |
| GET | `/api/floors` | List all floors with basic info. |
| GET | `/api/floors/:id/map` | Get floor map data: list of spaces on this floor with position/shape data and current status. |

### 7.2 Bookings

| Method | Path | Description |
|---|---|---|
| POST | `/api/bookings` | Create a new booking. Body: space_id, date, start_time, end_time, guest_name, guest_email, guest_phone, guest_company, referral_source, special_requests, addons (array of addon_type_ids), promo_code (optional). Returns the created booking with booking_ref. |
| GET | `/api/bookings/:id` | Get booking details by ID. Includes add-ons, promo info, and current status. |
| GET | `/api/bookings/ref/:ref` | Get booking details by booking reference (e.g., ND-20250211-0042). |
| PATCH | `/api/bookings/:id/cancel` | Cancel a booking. Only allowed if status is "confirmed". Sets status to "cancelled". |

### 7.3 Sessions

| Method | Path | Description |
|---|---|---|
| POST | `/api/sessions` | Create a new guest session. Returns session ID (UUID) and expires_at timestamp. |
| GET | `/api/sessions/:id` | Get session info (exists, expires_at). Used to validate session. |
| GET | `/api/sessions/:id/bookings` | Get all bookings for a guest session, ordered by start_time ascending. |

### 7.4 Promo Codes

| Method | Path | Description |
|---|---|---|
| POST | `/api/promo/validate` | Validate a promo code. Body: code, session_id, space_type, base_amount. Returns: valid (boolean), discount_type, discount_value, discount_amount (calculated), error message if invalid. |

### 7.5 Admin -- Bookings

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/bookings` | List all non-expired bookings. Supports query params: `status`, `floor`, `space_type`, `date_from`, `date_to`, `search` (booking ref or guest name). Ordered by start_time. Paginated with `page` and `limit` params. |
| PATCH | `/api/admin/bookings/:id/status` | Update booking status. Body: `status` (one of: confirmed, checked_in, in_progress, completed, cancelled, no_show). |

### 7.6 Admin -- Spaces

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/spaces` | List all spaces with admin-relevant info (includes booking counts, maintenance status). |
| PATCH | `/api/admin/spaces/:id` | Update space details. Body: any of `name`, `hourly_rate`, `capacity`, `is_available`, `amenity_ids` (array). |
| GET | `/api/admin/spaces/:id/bookings` | Get upcoming bookings for a specific space (next 24 hours). |

### 7.7 Admin -- Analytics

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/analytics/overview` | Returns quick stats: active_bookings_now, total_bookings_today, revenue_today, occupancy_rate, avg_duration. |
| GET | `/api/admin/analytics/bookings-chart` | Bookings per day for the last 7 days. Returns array of {date, count}. |
| GET | `/api/admin/analytics/revenue-chart` | Revenue per day for the last 7 days. Returns array of {date, revenue}. |
| GET | `/api/admin/analytics/popular-spaces` | Top 10 most-booked spaces. Returns array of {space_id, space_name, booking_count}. |
| GET | `/api/admin/analytics/peak-hours` | Booking density heatmap data. Returns 7x16 matrix: {day_of_week, hour, count}. |
| GET | `/api/admin/analytics/floor-comparison` | Per-floor stats: {floor_id, floor_name, occupancy_pct, total_revenue, total_bookings, avg_duration}. |
| GET | `/api/admin/analytics/space-type-breakdown` | Bookings by space type. Returns array of {space_type, count, percentage}. |

### 7.8 Health

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check endpoint. Returns 200 with {status: "ok", timestamp}. |

---

## 8. Frontend Pages & Components

### 8.1 Pages / Routes

| Route | Page | Description |
|---|---|---|
| `/` | Browse Spaces | Landing page. Hero area + space grid with search/filters. Primary entry point. |
| `/map` | Floor Map | Interactive SVG floor map with floor tabs. Could also be a section on the browse page. |
| `/spaces/:id` | Space Detail / Availability | Timeline/calendar availability view for a specific space. |
| `/book/:spaceId` | Booking Flow | 3-step booking wizard. May use query params for pre-filled date/time. |
| `/confirmation/:bookingId` | Booking Confirmation | Post-booking receipt with status tracker. |
| `/my-bookings` | My Bookings | Session bookings list with cancel action. |
| `/admin` | Admin Dashboard | Main admin page with quick stats, tabbed sections for bookings/spaces/analytics. |
| `/admin/bookings` | Admin Bookings | Live bookings feed (may be a tab within /admin). |
| `/admin/spaces` | Admin Spaces | Space management table (may be a tab within /admin). |
| `/admin/analytics` | Admin Analytics | Charts and analytics dashboard (may be a tab within /admin). |

**Design Decision**: The admin sub-pages (`/admin/bookings`, `/admin/spaces`, `/admin/analytics`) may be implemented as tabs within a single `/admin` page using client-side routing, or as separate pages with a shared admin layout. Either approach is acceptable.

### 8.2 Major Components

#### Layout Components
- `AppShell` -- Main layout wrapper (header, footer, content area)
- `Header` -- NeonDesk logo, navigation (Browse, Floor Map, My Bookings), session indicator
- `AdminLayout` -- Admin-specific layout with sidebar or tab navigation
- `Footer` -- Minimal footer with branding

#### Customer Components
- `SpaceGrid` -- Grid of SpaceCard components with filter/sort controls
- `SpaceCard` -- Individual space card (name, type, floor, capacity, rate, amenities, status)
- `SearchBar` -- Real-time search input
- `FilterPanel` -- Amenity multi-select, type filter, floor filter, available-now toggle
- `SortDropdown` -- Sort selector
- `FloorMap` -- SVG-based interactive floor map
- `FloorMapSpace` -- Individual SVG shape for a space on the map
- `SpaceTooltip` -- Hover tooltip on map spaces
- `FloorTabs` -- Floor selector tabs
- `MobileSpaceList` -- Simplified list view for mobile (replaces FloorMap)
- `AvailabilityTimeline` -- Day view horizontal timeline
- `WeekView` -- 7-day availability grid
- `TimelineBlock` -- Individual booked/available block on the timeline
- `CurrentTimeMarker` -- Vertical line indicating current time
- `DateNavigator` -- Previous/next day navigation with date picker
- `BookingWizard` -- Container for the 3-step flow with progress stepper
- `StepConfigure` -- Step 1: date, time, add-ons, price calculator
- `StepGuestDetails` -- Step 2: guest information form
- `StepReviewConfirm` -- Step 3: summary, promo code, payment, confirm
- `ProgressStepper` -- Visual step indicator (1-2-3)
- `PriceCalculator` -- Live price display component
- `AddonSelector` -- Checkbox list of applicable add-ons
- `PromoCodeInput` -- Promo code field with apply button and feedback
- `PaymentForm` -- Simulated payment form (display only)
- `BookingConfirmation` -- Receipt-style booking summary
- `StatusTracker` -- Horizontal stepper showing booking lifecycle status
- `MyBookingsList` -- List of session bookings
- `BookingListItem` -- Individual booking entry with status and cancel action
- `CancelDialog` -- Confirmation modal for cancellation
- `EmptyState` -- Reusable empty state message component

#### Admin Components
- `QuickStatsBar` -- Row of 5 metric cards
- `StatCard` -- Individual metric card (value, label, optional icon/trend)
- `BookingsFeed` -- Table of live bookings with status management
- `BookingRow` -- Individual booking row with status controls
- `StatusBadge` -- Color-coded status pill
- `StatusControl` -- Dropdown or buttons for status transitions
- `AdminFilters` -- Filters for the bookings feed
- `SpaceManagementTable` -- Table of all spaces with edit/toggle controls
- `SpaceEditModal` -- Modal/drawer for editing space details
- `MaintenanceToggle` -- Switch for availability/maintenance
- `SpaceMiniTimeline` -- Compact 24hr timeline of a space's bookings
- `AnalyticsDashboard` -- Container for all chart components
- `OccupancyGauge` -- Donut/gauge chart for occupancy rate
- `BookingsBarChart` -- Bar chart of bookings per day
- `RevenueLineChart` -- Line chart of revenue per day
- `PopularSpacesChart` -- Horizontal bar chart of popular spaces
- `PeakHoursHeatmap` -- Hour-of-day x day-of-week heatmap
- `FloorComparisonCards` -- Side-by-side floor stats
- `SpaceTypeDonut` -- Pie/donut chart of bookings by type
- `RefreshButton` -- Refresh data button with "Last updated" timestamp

#### Shared / UI Components
- `Button` -- Styled button (primary, secondary, ghost, danger variants)
- `Input` -- Styled text input
- `Select` -- Styled dropdown select
- `Badge` -- Tag/badge component (for amenities, types, statuses)
- `Modal` -- Reusable modal dialog
- `Tooltip` -- Reusable tooltip
- `LoadingSkeleton` -- Dark shimmer loading placeholder
- `Toast` -- Notification toast for success/error messages
- `DatePicker` -- Date selection component
- `TimePicker` -- Time selection component (30-min increments)

### 8.3 Component Hierarchy (Simplified)

```
AppShell
  Header
  [Customer Pages]
    Browse (/)
      SearchBar
      FilterPanel
      SortDropdown
      SpaceGrid
        SpaceCard (x30-35)
    FloorMap (/map)
      FloorTabs
      FloorMap (SVG)
        FloorMapSpace (x per floor)
        SpaceTooltip
      MobileSpaceList (mobile)
    SpaceDetail (/spaces/:id)
      AvailabilityTimeline / WeekView
        TimelineBlock
        CurrentTimeMarker
      DateNavigator
    BookingFlow (/book/:spaceId)
      BookingWizard
        ProgressStepper
        StepConfigure
          PriceCalculator
          AddonSelector
        StepGuestDetails
        StepReviewConfirm
          PromoCodeInput
          PaymentForm
    Confirmation (/confirmation/:bookingId)
      BookingConfirmation
      StatusTracker
    MyBookings (/my-bookings)
      MyBookingsList
        BookingListItem
          StatusTracker
          CancelDialog
      EmptyState
  Footer

AdminLayout
  [Admin Pages]
    AdminDashboard (/admin)
      QuickStatsBar
        StatCard (x5)
      [Tab: Bookings]
        AdminFilters
        BookingsFeed
          BookingRow
            StatusBadge
            StatusControl
      [Tab: Spaces]
        SpaceManagementTable
          MaintenanceToggle
          SpaceEditModal
          SpaceMiniTimeline
      [Tab: Analytics]
        AnalyticsDashboard
          OccupancyGauge
          BookingsBarChart
          RevenueLineChart
          PopularSpacesChart
          PeakHoursHeatmap
          FloorComparisonCards
          SpaceTypeDonut
          RefreshButton
```

---

## 9. Design System Specification

### 9.1 Color Palette

| Token | Hex | Usage |
|---|---|---|
| `--bg-primary` | `#0a0a0f` | Page background, main canvas |
| `--bg-secondary` | `#12121a` | Card backgrounds, elevated surfaces |
| `--bg-tertiary` | `#1a1a2e` | Hover states, active tab backgrounds |
| `--border-default` | `#2a2a3a` | Card borders, dividers |
| `--border-glow` | `#00f0ff33` | Subtle border glow on focus/hover |
| `--text-primary` | `#f0f0f0` | Main body text |
| `--text-secondary` | `#a0a0b0` | Muted text, labels, descriptions |
| `--text-tertiary` | `#6b7280` | Disabled text, placeholders |
| `--neon-cyan` | `#00f0ff` | Primary accent: links, active states, primary buttons, chart primary color |
| `--neon-green` | `#39ff14` | Available status, success states, positive metrics |
| `--neon-amber` | `#ff9f1c` | Warning status, upcoming availability, secondary chart color |
| `--neon-red` | `#ff3366` | Occupied status, error states, destructive actions |
| `--neon-purple` | `#a855f7` | Tertiary accent for charts, badges (design decision: added for visual variety) |
| `--muted-green` | `#2a9d4a` | Completed status badge |
| `--grey-muted` | `#6b7280` | No-show status, disabled elements |

### 9.2 Glow Effects

```css
/* Neon glow for available spaces on floor map */
.glow-green {
  filter: drop-shadow(0 0 6px #39ff14) drop-shadow(0 0 12px #39ff1466);
}

/* Neon glow for primary interactive elements */
.glow-cyan {
  filter: drop-shadow(0 0 6px #00f0ff) drop-shadow(0 0 12px #00f0ff66);
}

/* Neon glow for warning elements */
.glow-amber {
  filter: drop-shadow(0 0 6px #ff9f1c) drop-shadow(0 0 12px #ff9f1c66);
}

/* Subtle pulse for "available now" indicators */
@keyframes neon-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
.pulse-available {
  animation: neon-pulse 2s ease-in-out infinite;
}
```

### 9.3 Typography

| Element | Font Family | Weight | Size | Notes |
|---|---|---|---|---|
| Logo / Brand | `'Space Grotesk', sans-serif` | 700 | 24px | Geometric, futuristic feel |
| Headings (h1-h3) | `'Space Grotesk', sans-serif` | 600-700 | 32/24/20px | |
| Headings (h4-h6) | `'Inter', sans-serif` | 600 | 18/16/14px | |
| Body text | `'Inter', sans-serif` | 400 | 16px / 14px | |
| Data labels, stats | `'JetBrains Mono', monospace` | 500 | 14px | For numbers, prices, booking refs |
| Code / Reference IDs | `'JetBrains Mono', monospace` | 400 | 13px | Booking refs, promo codes |
| Buttons | `'Inter', sans-serif` | 600 | 14px | Uppercase optional for primary CTAs |

**Font Loading**: Use `next/font` to load Google Fonts (Space Grotesk, Inter, JetBrains Mono) with `display: swap`.

### 9.4 UI Patterns

#### Glass-Morphism Cards

```css
.glass-card {
  background: rgba(18, 18, 26, 0.8);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(42, 42, 58, 0.6);
  border-radius: 12px;
}
```

#### Card Elevation

- Default: `border: 1px solid var(--border-default)`
- Hover: `border-color: var(--border-glow)` with box-shadow glow
- Active/Selected: `border-color: var(--neon-cyan)` with stronger glow

#### Buttons

| Variant | Background | Text | Border | Hover |
|---|---|---|---|---|
| Primary | `#00f0ff` | `#0a0a0f` | none | Brighten + glow |
| Secondary | transparent | `#00f0ff` | 1px solid `#00f0ff` | Fill with cyan at 10% opacity |
| Ghost | transparent | `#a0a0b0` | none | Text brightens to white |
| Danger | transparent | `#ff3366` | 1px solid `#ff3366` | Fill with red at 10% opacity |
| Disabled | `#2a2a3a` | `#6b7280` | none | No hover effect |

#### Rounded Corners

- Cards: `border-radius: 12px`
- Buttons: `border-radius: 8px`
- Inputs: `border-radius: 8px`
- Badges/Pills: `border-radius: 9999px` (fully rounded)
- Tooltips: `border-radius: 8px`

#### Spacing Scale

Use Tailwind's default spacing scale (4px base): `p-2` (8px), `p-3` (12px), `p-4` (16px), `p-6` (24px), `p-8` (32px). Standard gap between cards: `gap-4` (16px) or `gap-6` (24px).

### 9.5 Animation & Interaction Specs

| Interaction | Animation | Duration | Easing |
|---|---|---|---|
| Page transitions | Fade in | 200ms | ease-out |
| Card hover | Border glow + slight scale(1.02) | 200ms | ease-out |
| Filter/sort changes | Content cross-fade | 150ms | ease-in-out |
| Tab switch | Underline slide + content fade | 200ms | ease-out |
| Floor map space status change | Color fade | 300ms | ease-in-out |
| Tooltip show | Fade in + translate-y(-4px) | 150ms | ease-out |
| Tooltip hide | Fade out | 100ms | ease-in |
| Modal open | Fade in + scale from 0.95 | 200ms | ease-out |
| Modal close | Fade out + scale to 0.95 | 150ms | ease-in |
| Chart load | Bars grow / line draws / donut fills | 600ms | ease-out |
| Loading skeleton | Dark shimmer sweep left-to-right | 1.5s loop | linear |
| "Available now" pulse | Opacity oscillation 1.0 -> 0.6 -> 1.0 | 2s loop | ease-in-out |
| Status change (badge) | Brief flash/pulse | 300ms | ease-out |
| Button click | Scale down to 0.97 then back | 100ms | ease-out |
| Toast notification | Slide in from top-right + fade | 300ms in, 200ms out | ease-out |

### 9.6 Floor Map Design

- **Background**: Dark canvas (`#0a0a0f`) with subtle grid lines (`#1a1a2e`, 1px, dashed).
- **Spaces**: Shapes with neon-colored strokes (2px) and semi-transparent fills. Glow via CSS `filter: drop-shadow`.
- **Labels**: Space name rendered as `<text>` inside or adjacent to each shape, white text, 11-12px font size.
- **Common Areas**: Rendered as grey background shapes (`#1a1a2e`) with labels like "Corridor", "Kitchen", "Lounge" in muted text.
- **Legend**: Small legend in the corner: green = Available, amber = Soon Available, red = Occupied, grey = Maintenance.

### 9.7 Chart Theming

- **Background**: Transparent (chart sits on dark card background).
- **Grid Lines**: `#2a2a3a`, 1px.
- **Axis Labels**: `#a0a0b0`, 12px, Inter.
- **Primary Data Color**: `#00f0ff` (neon cyan).
- **Secondary Data Color**: `#ff9f1c` (neon amber).
- **Tertiary Data Color**: `#a855f7` (neon purple).
- **Positive Indicator**: `#39ff14` (neon green).
- **Area Fill**: Linear gradient from data color at 30% opacity to transparent.
- **Tooltip**: Dark background (`#12121a`), white text, neon cyan border.

---

## 10. Seed Data Specification

### 10.1 Floors

| floor_number | name | description |
|---|---|---|
| 1 | The Grid | Collaborative and social work environment -- open layout with community vibes, ideal for networking and team collaboration. |
| 2 | The Vault | Focused and premium workspace -- quieter atmosphere with enhanced privacy, designed for deep work and executive needs. |

### 10.2 Space Types

| id | name | icon |
|---|---|---|
| 1 | Hot Desk | desk |
| 2 | Dedicated Desk | dedicated-desk |
| 3 | Phone Booth | phone-booth |
| 4 | Meeting Room | meeting-room |
| 5 | Private Office | office |
| 6 | Event Space | event |

### 10.3 Amenities

| id | name | icon |
|---|---|---|
| 1 | External Monitor | monitor |
| 2 | Standing Desk | standing-desk |
| 3 | Whiteboard | whiteboard |
| 4 | Video Conferencing | video |
| 5 | Phone | phone |
| 6 | Printer Access | printer |
| 7 | Natural Light | sun |
| 8 | Power Outlets (4+) | power |
| 9 | Lockable Storage | lock |
| 10 | Coffee Machine | coffee |

### 10.4 Add-on Types

| id | name | price | applicable_space_types |
|---|---|---|---|
| 1 | Catering package -- coffee & snacks | $15.00 | ALL |
| 2 | AV equipment setup | $25.00 | Meeting Room, Event Space |
| 3 | Extra monitor | $10.00 | Hot Desk, Dedicated Desk |
| 4 | Parking pass | $8.00 | ALL |

### 10.5 Promo Codes

| code | discount_type | discount_value | applicable_space_types | description |
|---|---|---|---|---|
| FIRSTVISIT | percentage | 20 | ALL | 20% off first booking |
| NEONVIP | percentage | 15 | ALL | 15% off VIP discount |
| TEAMDAY | fixed | 10.00 | Meeting Room, Event Space | $10 off meeting rooms |

### 10.6 Spaces -- Floor 1 "The Grid" (17 spaces)

| # | Name | Type | Capacity | Rate/hr | Amenities (IDs) |
|---|---|---|---|---|---|
| 1 | Circuit -- Hot Desk A1 | Hot Desk | 1 | $5.00 | 7, 8, 10 |
| 2 | Pixel -- Hot Desk A2 | Hot Desk | 1 | $5.00 | 7, 8, 10 |
| 3 | Byte -- Hot Desk A3 | Hot Desk | 1 | $5.00 | 8, 10 |
| 4 | Node -- Hot Desk A4 | Hot Desk | 1 | $5.00 | 8, 10 |
| 5 | Render -- Hot Desk B1 | Hot Desk | 1 | $7.00 | 1, 7, 8, 10 |
| 6 | Kernel -- Hot Desk B2 | Hot Desk | 1 | $7.00 | 1, 7, 8, 10 |
| 7 | Syntax -- Hot Desk B3 | Hot Desk | 1 | $7.00 | 1, 8, 10 |
| 8 | Cache -- Hot Desk B4 | Hot Desk | 1 | $7.00 | 1, 8, 10 |
| 9 | Terminal -- Dedicated Desk C1 | Dedicated Desk | 1 | $12.00 | 1, 2, 7, 8, 9, 10 |
| 10 | Compile -- Dedicated Desk C2 | Dedicated Desk | 1 | $12.00 | 1, 2, 7, 8, 9, 10 |
| 11 | Runtime -- Dedicated Desk C3 | Dedicated Desk | 1 | $12.00 | 1, 7, 8, 9, 10 |
| 12 | Debug -- Dedicated Desk C4 | Dedicated Desk | 1 | $12.00 | 1, 8, 9, 10 |
| 13 | Ping -- Phone Booth 1A | Phone Booth | 1 | $10.00 | 5, 8 |
| 14 | Echo -- Phone Booth 1B | Phone Booth | 1 | $10.00 | 5, 8 |
| 15 | Sync -- Meeting Room 1A | Meeting Room | 4 | $25.00 | 1, 3, 4, 5, 7, 8, 10 |
| 16 | Merge -- Meeting Room 1B | Meeting Room | 8 | $40.00 | 1, 3, 4, 5, 7, 8, 10 |
| 17 | Firewall -- Private Office 1 | Private Office | 3 | $35.00 | 1, 2, 5, 7, 8, 9, 10 |

**Floor 1 Summary**: 8 Hot Desks ($5-$7/hr), 4 Dedicated Desks ($12/hr), 2 Phone Booths ($10/hr), 2 Meeting Rooms ($25-$40/hr, 4-person and 8-person), 1 Private Office ($35/hr).

### 10.7 Spaces -- Floor 2 "The Vault" (15 spaces)

| # | Name | Type | Capacity | Rate/hr | Amenities (IDs) |
|---|---|---|---|---|---|
| 18 | Phantom -- Hot Desk D1 | Hot Desk | 1 | $8.00 | 1, 7, 8, 10 |
| 19 | Cipher -- Hot Desk D2 | Hot Desk | 1 | $8.00 | 1, 7, 8, 10 |
| 20 | Stealth -- Hot Desk D3 | Hot Desk | 1 | $8.00 | 7, 8, 10 |
| 21 | Shadow -- Hot Desk D4 | Hot Desk | 1 | $8.00 | 7, 8, 10 |
| 22 | Vault -- Dedicated Desk E1 | Dedicated Desk | 1 | $15.00 | 1, 2, 7, 8, 9, 10 |
| 23 | Keystone -- Dedicated Desk E2 | Dedicated Desk | 1 | $15.00 | 1, 2, 7, 8, 9, 10 |
| 24 | Archive -- Dedicated Desk E3 | Dedicated Desk | 1 | $15.00 | 1, 2, 7, 8, 9, 10 |
| 25 | Nexus -- Dedicated Desk E4 | Dedicated Desk | 1 | $15.00 | 1, 2, 7, 8, 9, 10 |
| 26 | Signal -- Phone Booth 2A | Phone Booth | 1 | $12.00 | 4, 5, 8 |
| 27 | Beacon -- Phone Booth 2B | Phone Booth | 1 | $12.00 | 4, 5, 8 |
| 28 | Bandwidth -- Meeting Room 2A | Meeting Room | 6 | $35.00 | 1, 3, 4, 5, 7, 8, 10 |
| 29 | Protocol -- Meeting Room 2B | Meeting Room | 12 | $60.00 | 1, 3, 4, 5, 7, 8, 10 |
| 30 | Mainframe -- Private Office 2A | Private Office | 4 | $45.00 | 1, 2, 4, 5, 7, 8, 9, 10 |
| 31 | Bastion -- Private Office 2B | Private Office | 2 | $40.00 | 1, 2, 5, 7, 8, 9, 10 |
| 32 | Hyperion -- Event Space | Event Space | 12 | $75.00 | 1, 3, 4, 5, 7, 8, 10 |

**Floor 2 Summary**: 4 Hot Desks ($8/hr), 4 Dedicated Desks ($15/hr), 2 Phone Booths ($12/hr), 2 Meeting Rooms ($35-$60/hr, 6-person and 12-person), 2 Private Offices ($40-$45/hr), 1 Event Space ($75/hr).

**Total**: 32 spaces across 2 floors.

### 10.8 Sample Bookings (Seed Data)

Seed 8-10 sample bookings to populate the admin dashboard and floor map on first load. These use a long-lived "demo" guest session that does not expire (or has an extended TTL of 24 hours).

| # | Space | Date | Start | End | Guest Name | Status | Add-ons |
|---|---|---|---|---|---|---|---|
| 1 | Circuit -- Hot Desk A1 | Today | 09:00 | 12:00 | Alex Chen | in_progress | Parking pass |
| 2 | Sync -- Meeting Room 1A | Today | 10:00 | 11:30 | Jordan Rivera | checked_in | Catering, AV equipment |
| 3 | Bandwidth -- Meeting Room 2A | Today | 13:00 | 16:00 | Sam Nakamura | confirmed | AV equipment |
| 4 | Terminal -- Dedicated Desk C1 | Today | 08:00 | 17:00 | Morgan Blake | in_progress | Extra monitor, Parking pass |
| 5 | Firewall -- Private Office 1 | Today | 11:00 | 15:00 | Taylor Osei | confirmed | Catering |
| 6 | Protocol -- Meeting Room 2B | Today | 14:00 | 17:00 | Riley Johnson | confirmed | Catering, AV equipment |
| 7 | Phantom -- Hot Desk D1 | Tomorrow | 09:00 | 13:00 | Casey Kim | confirmed | -- |
| 8 | Hyperion -- Event Space | Tomorrow | 10:00 | 18:00 | Dana Petrov | confirmed | Catering, AV equipment, Parking pass |
| 9 | Mainframe -- Private Office 2A | Today | 09:00 | 12:00 | Avery Lin | completed | -- |
| 10 | Pixel -- Hot Desk A2 | Today | 15:00 | 18:00 | Jamie Ortiz | confirmed | -- |

**Design Decision**: The demo session for seed bookings should have a `created_at` in the recent past and an `expires_at` set to 24 hours from seeding time, or the cleanup job should be aware of the demo session and skip it. Alternatively, re-seed sample bookings each time the cleanup job runs if fewer than 5 active bookings remain, to keep the demo looking populated.

---

## 11. QA Acceptance Criteria

### 11.1 Space Browsing

| # | Test Scenario | Expected Result |
|---|---|---|
| QB-1 | Load the browse page | All 32 spaces displayed as cards with name, type, floor, capacity, rate, amenities, and status indicator |
| QB-2 | Type "monitor" in search | Only spaces with "External Monitor" amenity are shown |
| QB-3 | Type "meeting" in search | Meeting Room type spaces are shown |
| QB-4 | Select "Standing Desk" amenity filter | Only spaces with standing desk amenity are displayed |
| QB-5 | Select "Standing Desk" AND "Whiteboard" amenity filters | Spaces with EITHER amenity are shown (OR logic) |
| QB-6 | Filter by "Meeting Room" type | Only 4 meeting rooms shown |
| QB-7 | Filter by "Floor 2" | Only 15 Floor 2 spaces shown |
| QB-8 | Sort by "Price: Low to High" | Hot desks at $5/hr appear first, Event Space at $75/hr last |
| QB-9 | Sort by "Price: High to Low" | Event Space at $75/hr first, $5/hr hot desks last |
| QB-10 | Sort by "Capacity" | Spaces sorted from smallest (1) to largest (12) |
| QB-11 | Toggle "Available Now" on when some spaces are booked | Only unbooked spaces appear |
| QB-12 | Combine type filter + floor filter + sort | Results correctly filtered and sorted |
| QB-13 | Search with no results | Empty state displayed: "No spaces match your search" |
| QB-14 | Clear all filters | All 32 spaces shown again |

### 11.2 Floor Map

| # | Test Scenario | Expected Result |
|---|---|---|
| QM-1 | Open floor map, Floor 1 tab | 17 spaces rendered as SVG shapes on the map |
| QM-2 | Switch to Floor 2 tab | 15 spaces rendered for Floor 2 |
| QM-3 | Available space | Displayed with green glow/fill |
| QM-4 | Currently booked space | Displayed with red muted fill |
| QM-5 | Space booked but available within 2 hrs | Displayed with amber glow |
| QM-6 | Space under maintenance | Greyed out with maintenance icon, not clickable for booking |
| QM-7 | Hover available space | Tooltip shows name, type, rate, capacity, "Available now" |
| QM-8 | Hover occupied space | Tooltip shows name, type, rate, capacity, "Next available: [time]" |
| QM-9 | Click available space | Navigates to availability timeline for that space |
| QM-10 | View on mobile (< 768px) | SVG map replaced by list view with status dots |
| QM-11 | Wait 15 seconds after a booking is made | Map status updates without page reload |

### 11.3 Availability Timeline

| # | Test Scenario | Expected Result |
|---|---|---|
| QT-1 | Open timeline for a space with bookings | Day view shows booked blocks (colored) and available slots |
| QT-2 | Current time marker | Vertical line at current time position |
| QT-3 | Navigate to next day | Timeline shows next day's availability |
| QT-4 | Switch to week view | 7-day grid displayed with daily summaries |
| QT-5 | Click an available slot | Booking flow opens with space and time pre-filled |
| QT-6 | View space with no bookings | Full day shown as available (all green/open) |
| QT-7 | Booked slot | Shows "Booked" text, not clickable for booking |

### 11.4 Booking Flow

| # | Test Scenario | Expected Result |
|---|---|---|
| QBK-1 | Start booking flow for a hot desk | Step 1 shows space details, date picker, time selectors, applicable add-ons (Catering, Extra monitor, Parking) -- no AV equipment |
| QBK-2 | Start booking flow for a meeting room | Step 1 shows AV equipment add-on; no Extra monitor add-on |
| QBK-3 | Select 2-hour slot at $25/hr | Running price shows $50.00 |
| QBK-4 | Add catering ($15) and parking ($8) to a 2-hr $25/hr room | Price updates to $50 + $15 + $8 = $73.00 |
| QBK-5 | Set end time earlier than start time | Validation error, cannot proceed |
| QBK-6 | Set duration > 8 hours | Validation error or end time capped |
| QBK-7 | Proceed to Step 2 | Guest details form shown |
| QBK-8 | Submit Step 2 with empty name | Validation error on name field |
| QBK-9 | Submit Step 2 with invalid email "abc" | Validation error on email field |
| QBK-10 | Complete Step 2 with valid data | Proceeds to Step 3 |
| QBK-11 | Step 3 shows full summary | Space, date, time, duration, base price, add-ons, total all displayed correctly |
| QBK-12 | Apply promo code "FIRSTVISIT" | 20% discount applied, total recalculated, success message shown |
| QBK-13 | Apply invalid promo code "BADCODE" | Error message "Invalid promo code" shown |
| QBK-14 | Apply "TEAMDAY" to a hot desk booking | Error message -- this code is only valid for meeting rooms |
| QBK-15 | Apply "TEAMDAY" to a meeting room | $10 discount applied |
| QBK-16 | Apply "FIRSTVISIT" again in same session (already used) | Error message "This promo code has already been used" |
| QBK-17 | Fill simulated payment fields and confirm | Booking created, redirected to confirmation page |
| QBK-18 | Leave payment card number empty, click confirm | Validation: all three payment fields required (non-empty) |
| QBK-19 | Navigate back from Step 3 to Step 1 | Previous data preserved |

### 11.5 Booking Confirmation & Status Tracking

| # | Test Scenario | Expected Result |
|---|---|---|
| QC-1 | View confirmation page | Booking reference shown (format: ND-YYYYMMDD-NNNN), all details in receipt format |
| QC-2 | Status tracker shows "Confirmed" | First step highlighted in stepper |
| QC-3 | Admin changes status to "Checked In" | Within 15 seconds, customer's status tracker updates to show "Checked In" highlighted |
| QC-4 | Admin changes status to "Completed" | Stepper shows all steps as completed |
| QC-5 | "View My Bookings" link | Navigates to My Bookings page |
| QC-6 | "Book Another Space" link | Navigates to browse page |

### 11.6 My Bookings

| # | Test Scenario | Expected Result |
|---|---|---|
| QMB-1 | View with no bookings | Empty state message shown with link to browse |
| QMB-2 | View with 3 bookings | All 3 listed, sorted by start time |
| QMB-3 | Cancel a confirmed booking | Confirmation dialog appears; after confirming, status changes to "Cancelled" |
| QMB-4 | Cancel button for checked-in booking | Cancel button not available (only available for "Confirmed" status) |
| QMB-5 | Booking shows correct status | Stepper reflects current status for each booking |

### 11.7 Admin -- Bookings Feed

| # | Test Scenario | Expected Result |
|---|---|---|
| QAB-1 | Open admin bookings | All non-expired bookings displayed with reference, guest, space, time, status |
| QAB-2 | Update booking status to "Checked In" | Status updates in table; customer side reflects change within 15 seconds |
| QAB-3 | Set status to "No Show" | Status badge shows grey "No Show" |
| QAB-4 | Filter by status "Confirmed" | Only confirmed bookings shown |
| QAB-5 | Search by booking reference | Matching booking found |
| QAB-6 | Search by guest name | Matching bookings found |
| QAB-7 | Filter by floor "Floor 2" | Only bookings for Floor 2 spaces shown |

### 11.8 Admin -- Space Management

| # | Test Scenario | Expected Result |
|---|---|---|
| QAS-1 | View space management | All 32 spaces listed with details |
| QAS-2 | Toggle space to "Under Maintenance" | Space immediately greyed out on customer floor map; not bookable |
| QAS-3 | Toggle back to "Available" | Space re-appears on floor map with normal status |
| QAS-4 | Edit space price from $25 to $30 | Updated price reflected on customer browse page immediately |
| QAS-5 | Edit space amenities | Updated amenities reflected on customer side |
| QAS-6 | Space under maintenance with existing booking | Existing booking is NOT cancelled; proceeds normally |

### 11.9 Admin -- Analytics

| # | Test Scenario | Expected Result |
|---|---|---|
| QAA-1 | View analytics dashboard | All chart types rendered: occupancy gauge, bookings bar, revenue line, popular spaces, heatmap, floor comparison, type breakdown |
| QAA-2 | Occupancy gauge reflects current state | Percentage matches (active bookings / available spaces) |
| QAA-3 | Revenue chart shows today's data | Dollar amount matches sum of today's booking totals |
| QAA-4 | Click "Refresh" | All charts update; "Last updated" timestamp refreshes |
| QAA-5 | Charts animate on load | Bars grow, line draws, donut fills -- smooth 600ms animation |
| QAA-6 | Analytics only show non-expired data | After session expiry and cleanup, expired bookings no longer appear in analytics |

### 11.10 Edge Cases & Critical Paths

| # | Scenario | Expected Behavior |
|---|---|---|
| QE-1 | **Double booking prevention**: Two users try to book the same space/time simultaneously | Only one succeeds; the second receives a 409 conflict error with a user-friendly message |
| QE-2 | **Promo code single use per session** | Second attempt to use same promo code in same session is rejected |
| QE-3 | **TEAMDAY on non-meeting-room** | Rejected with clear error message |
| QE-4 | **Session expiry during booking flow** | If session expires mid-flow, a new session is created transparently; user can continue (booking is associated with new session) |
| QE-5 | **Session expiry and data cleanup** | After 2 hours, guest session and all associated bookings are deleted by the cleanup job |
| QE-6 | **Cleanup job runs every 15 minutes** | Expired sessions are purged; non-expired sessions and persistent data are untouched |
| QE-7 | **Booking past operating hours** | Cannot select times outside 06:00-22:00 |
| QE-8 | **Booking in the past** | Cannot select a start time that has already passed (for today's date) |
| QE-9 | **Maximum booking duration** | Cannot exceed 8 hours per single booking |
| QE-10 | **Minimum booking duration** | Cannot book less than 1 hour |
| QE-11 | **Admin marks space as maintenance while someone is on Step 1** | When user proceeds to confirm, space availability check fails with message to choose another space |
| QE-12 | **Concurrent status updates by admin** | Last write wins; no complex conflict resolution needed for demo |
| QE-13 | **Cancel booking frees the time slot** | After cancellation, the time slot appears available on the floor map and timeline |
| QE-14 | **Promo code discount calculation** | Percentage discount applied to base_price only (not add-ons). Fixed discount applied to total. Discount cannot exceed the total (minimum total is $0). |
| QE-15 | **Large screen admin, small screen customer** | Admin shows "desktop required" on mobile; customer is fully responsive |
| QE-16 | **Booking for 14 days in advance** | Maximum forward booking window is 14 days |
| QE-17 | **Empty analytics** | If no bookings exist, charts display zero/empty states gracefully -- no crashes or error screens |

---

## Appendix A: Design Decisions & Assumptions

The following decisions were made where the brief was ambiguous:

1. **Event Space type**: Added as a 6th space type since the brief mentions an event space on Floor 2 but only lists 5 types. It behaves like a large meeting room.
2. **Promo discount basis**: Percentage-based promo discounts apply to `base_price` (hourly rate x hours), not to add-ons. Fixed discounts ($10 off from TEAMDAY) apply to the total. The total cannot go below $0.
3. **Forward booking window**: Set to 14 days. The brief does not specify a maximum advance booking period; 14 days is reasonable for a co-working demo.
4. **Operating hours**: 06:00 to 22:00 (matching the timeline view spec). All bookings must start and end within this window.
5. **Booking reference format**: `ND-YYYYMMDD-NNNN` where NNNN is zero-padded and resets daily. Generated server-side.
6. **Admin sub-pages**: Can be implemented as tabs within a single `/admin` page or as separate routes. Either approach is valid.
7. **Demo seed bookings**: Use a special demo guest session with extended TTL (24 hours) or re-seed periodically. The cleanup job should either skip this session or replenish sample data.
8. **Neon purple accent**: Added `#a855f7` as a tertiary chart/accent color for visual variety in multi-series charts. Not in the original brief but consistent with the aesthetic.
9. **Floor 2 phone booths have video conferencing**: Added video conferencing amenity to Floor 2 phone booths as a "premium" floor feature, consistent with "The Vault" being the premium floor.
10. **Space count**: 32 total (17 on Floor 1, 15 on Floor 2) -- within the 30-35 range specified.
11. **Floor map coordinates**: Stored in the database as position/size fields. Actual SVG layout values will be determined during frontend development.
12. **Polling vs WebSocket**: HTTP polling every 15 seconds is the recommended approach for simplicity. WebSocket may be used if development time permits.

---

## 12. Architecture Specification

> Implementation-ready technical architecture for all development agents.

### 12.1 Project Structure

```
neondesk/
├── backend/
│   ├── src/
│   │   ├── server.js          (Express app entry point)
│   │   ├── config/
│   │   │   └── db.js          (PostgreSQL connection pool)
│   │   ├── db/
│   │   │   ├── migrations/
│   │   │   │   └── 001_schema.sql
│   │   │   └── seed.js        (Database seeding logic)
│   │   ├── routes/
│   │   │   ├── spaces.js      (GET /api/spaces, /api/spaces/:id, /api/spaces/:id/availability, /api/floors, /api/floors/:id/map)
│   │   │   ├── bookings.js    (POST /api/bookings, GET /api/bookings/:id, /api/bookings/ref/:ref, PATCH /api/bookings/:id/cancel)
│   │   │   ├── sessions.js    (POST /api/sessions, GET /api/sessions/:id, GET /api/sessions/:id/bookings)
│   │   │   ├── promoCodes.js  (POST /api/promo/validate)
│   │   │   └── admin.js       (All /api/admin/* endpoints)
│   │   ├── middleware/
│   │   │   ├── errorHandler.js (Global error handler)
│   │   │   └── sessionMiddleware.js (Session validation/extraction from headers)
│   │   ├── services/
│   │   │   ├── bookingService.js    (Booking CRUD, conflict detection, reference generation)
│   │   │   ├── spaceService.js      (Space queries, availability, floor map data)
│   │   │   ├── sessionService.js    (Session create/validate/lookup)
│   │   │   ├── analyticsService.js  (All analytics aggregation queries)
│   │   │   └── cleanupService.js    (Expired session purge + demo re-seed)
│   │   └── utils/
│   │       └── helpers.js     (Date formatting, reference generation, validation helpers)
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/               (Next.js App Router)
│   │   │   ├── layout.js      (Root layout with fonts, global styles, session provider)
│   │   │   ├── page.js        (Space browsing / landing)
│   │   │   ├── floor-map/
│   │   │   │   └── page.js    (Interactive floor map)
│   │   │   ├── book/[spaceId]/
│   │   │   │   └── page.js    (3-step booking wizard)
│   │   │   ├── booking/[id]/
│   │   │   │   └── page.js    (Booking confirmation & status tracker)
│   │   │   ├── my-bookings/
│   │   │   │   └── page.js    (Session bookings list)
│   │   │   └── admin/
│   │   │       ├── layout.js  (Admin layout with tab navigation)
│   │   │       └── page.js    (Admin dashboard with tabs: bookings, spaces, analytics)
│   │   ├── components/
│   │   │   ├── layout/        (AppShell, Header, Footer, AdminLayout)
│   │   │   ├── spaces/        (SpaceGrid, SpaceCard, FilterPanel, SearchBar, SortDropdown)
│   │   │   ├── floor-map/     (FloorMap, FloorMapSpace, SpaceTooltip, FloorTabs, MobileSpaceList)
│   │   │   ├── timeline/      (AvailabilityTimeline, WeekView, TimelineBlock, CurrentTimeMarker, DateNavigator)
│   │   │   ├── booking/       (BookingWizard, StepConfigure, StepGuestDetails, StepReviewConfirm, ProgressStepper, PriceCalculator, AddonSelector, PromoCodeInput, PaymentForm)
│   │   │   ├── confirmation/  (BookingConfirmation, StatusTracker)
│   │   │   ├── my-bookings/   (MyBookingsList, BookingListItem, CancelDialog)
│   │   │   ├── admin/         (QuickStatsBar, StatCard, BookingsFeed, BookingRow, StatusBadge, StatusControl, AdminFilters, SpaceManagementTable, SpaceEditModal, MaintenanceToggle, SpaceMiniTimeline, AnalyticsDashboard, OccupancyGauge, BookingsBarChart, RevenueLineChart, PopularSpacesChart, PeakHoursHeatmap, FloorComparisonCards, SpaceTypeDonut, RefreshButton)
│   │   │   └── ui/            (Button, Input, Select, Badge, Modal, Tooltip, LoadingSkeleton, Toast, DatePicker, TimePicker, EmptyState)
│   │   ├── lib/
│   │   │   ├── api.js         (API client -- centralized fetch wrapper with base URL, error handling, session header injection)
│   │   │   └── utils.js       (Date formatting, price formatting, status helpers)
│   │   └── styles/
│   │       └── globals.css    (Tailwind directives, CSS custom properties, glow effects, animations)
│   ├── public/
│   │   └── favicon.ico
│   ├── tailwind.config.js     (Neon design system colors and theme extensions)
│   ├── next.config.js         (API proxy rewrite to backend)
│   └── package.json
└── master.md
```

### 12.2 Complete Database Schema (SQL)

```sql
-- ============================================================
-- NeonDesk Database Schema
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PERSISTENT TABLES (never auto-deleted)
-- ============================================================

-- Floors
CREATE TABLE floors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    floor_number INTEGER NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Space Types
CREATE TABLE space_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(50)
);

-- Spaces
CREATE TABLE spaces (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    floor_id INTEGER NOT NULL REFERENCES floors(id),
    space_type_id INTEGER NOT NULL REFERENCES space_types(id),
    capacity INTEGER NOT NULL CHECK (capacity >= 1 AND capacity <= 50),
    hourly_rate DECIMAL(8,2) NOT NULL CHECK (hourly_rate > 0),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    position_x FLOAT DEFAULT 0,
    position_y FLOAT DEFAULT 0,
    width FLOAT DEFAULT 100,
    height FLOAT DEFAULT 60,
    shape VARCHAR(20) NOT NULL DEFAULT 'rect' CHECK (shape IN ('rect', 'circle', 'roundedRect')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_spaces_floor_id ON spaces(floor_id);
CREATE INDEX idx_spaces_space_type_id ON spaces(space_type_id);
CREATE INDEX idx_spaces_is_available ON spaces(is_available);

-- Amenities
CREATE TABLE amenities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    icon VARCHAR(50)
);

-- Space-Amenities Junction
CREATE TABLE space_amenities (
    space_id INTEGER NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
    amenity_id INTEGER NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
    PRIMARY KEY (space_id, amenity_id)
);

CREATE INDEX idx_space_amenities_amenity_id ON space_amenities(amenity_id);

-- Add-on Types
CREATE TABLE addon_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    price DECIMAL(8,2) NOT NULL CHECK (price >= 0),
    applicable_space_types TEXT[],
    description TEXT
);

-- Promo Codes
CREATE TABLE promo_codes (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value DECIMAL(8,2) NOT NULL CHECK (discount_value > 0),
    applicable_space_types TEXT[],
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_promo_codes_code ON promo_codes(code);
CREATE INDEX idx_promo_codes_is_active ON promo_codes(is_active);

-- ============================================================
-- EPHEMERAL TABLES (cascade-deleted when sessions expire)
-- ============================================================

-- Guest Sessions
CREATE TABLE guest_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '2 hours')
);

CREATE INDEX idx_guest_sessions_expires_at ON guest_sessions(expires_at);

-- Bookings
CREATE TABLE bookings (
    id SERIAL PRIMARY KEY,
    booking_ref VARCHAR(20) NOT NULL UNIQUE,
    guest_session_id UUID NOT NULL REFERENCES guest_sessions(id) ON DELETE CASCADE,
    space_id INTEGER NOT NULL REFERENCES spaces(id),
    booking_date DATE NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    duration_hours DECIMAL(4,2) NOT NULL CHECK (duration_hours >= 1 AND duration_hours <= 8),
    base_price DECIMAL(8,2) NOT NULL CHECK (base_price >= 0),
    addon_total DECIMAL(8,2) NOT NULL DEFAULT 0 CHECK (addon_total >= 0),
    discount_amount DECIMAL(8,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_price DECIMAL(8,2) NOT NULL CHECK (total_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show')),
    guest_name VARCHAR(100) NOT NULL,
    guest_email VARCHAR(200) NOT NULL,
    guest_phone VARCHAR(20),
    guest_company VARCHAR(100),
    referral_source VARCHAR(50),
    special_requests TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_booking_times CHECK (end_time > start_time)
);

-- Primary index for availability/conflict checks: find overlapping bookings for a space on a date
CREATE INDEX idx_bookings_space_date_time ON bookings(space_id, booking_date, start_time, end_time);
-- Session-based lookups (my bookings)
CREATE INDEX idx_bookings_guest_session_id ON bookings(guest_session_id);
-- Reference lookups
CREATE INDEX idx_bookings_booking_ref ON bookings(booking_ref);
-- Status-based filtering (admin)
CREATE INDEX idx_bookings_status ON bookings(status);
-- Date-based lookups (analytics, admin feed)
CREATE INDEX idx_bookings_booking_date ON bookings(booking_date);
-- Composite for admin queries: date + status
CREATE INDEX idx_bookings_date_status ON bookings(booking_date, status);

-- Booking Add-ons Junction
CREATE TABLE booking_addons (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    addon_type_id INTEGER NOT NULL REFERENCES addon_types(id),
    price DECIMAL(8,2) NOT NULL CHECK (price >= 0)
);

CREATE INDEX idx_booking_addons_booking_id ON booking_addons(booking_id);

-- Promo Usage Tracking
CREATE TABLE promo_usage (
    id SERIAL PRIMARY KEY,
    promo_code_id INTEGER NOT NULL REFERENCES promo_codes(id),
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    guest_session_id UUID NOT NULL REFERENCES guest_sessions(id) ON DELETE CASCADE,
    discount_applied DECIMAL(8,2) NOT NULL CHECK (discount_applied >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_promo_per_session UNIQUE (promo_code_id, guest_session_id)
);

CREATE INDEX idx_promo_usage_guest_session ON promo_usage(guest_session_id);
CREATE INDEX idx_promo_usage_booking_id ON promo_usage(booking_id);

-- ============================================================
-- TRIGGER: Auto-update updated_at on bookings and spaces
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_spaces_updated_at
    BEFORE UPDATE ON spaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 12.3 API Contract Specification

#### 12.3.1 Common Conventions

- **Base URL**: `/api`
- **Content-Type**: `application/json` for all requests and responses
- **Session Header**: `x-session-id: <uuid>` -- sent by the frontend on all requests that need session context
- **Pagination**: Paginated endpoints accept `page` (default 1) and `limit` (default 20, max 100) query params. Response wraps data in `{ data: [...], pagination: { page, limit, total, totalPages } }`
- **Timestamps**: All timestamps returned in ISO 8601 format (UTC)
- **Error format**: `{ error: { code: string, message: string, details?: object } }`

**Standard HTTP Status Codes**:
| Code | Usage |
|------|-------|
| 200 | Success (GET, PATCH) |
| 201 | Created (POST) |
| 400 | Bad Request (validation errors) |
| 404 | Not Found |
| 409 | Conflict (double-booking, promo already used) |
| 500 | Internal Server Error |

#### 12.3.2 Spaces Endpoints

**GET /api/spaces**

List all spaces with filtering, searching, and sorting.

Query Parameters:
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| search | string | - | Search by space name, type name, or amenity name (case-insensitive) |
| type | string | - | Comma-separated space type IDs (e.g., "1,4") |
| floor | string | - | Comma-separated floor IDs (e.g., "1,2") |
| amenities | string | - | Comma-separated amenity IDs (e.g., "1,3,7") -- OR logic |
| available_now | boolean | false | If true, only return spaces with no current active booking |
| sort | string | "name" | One of: price_asc, price_desc, capacity, name |

Response (200):
```json
{
  "data": [
    {
      "id": 1,
      "name": "Circuit -- Hot Desk A1",
      "floor": { "id": 1, "name": "The Grid", "floor_number": 1 },
      "spaceType": { "id": 1, "name": "Hot Desk", "icon": "desk" },
      "capacity": 1,
      "hourlyRate": "5.00",
      "isAvailable": true,
      "shape": "rect",
      "amenities": [
        { "id": 7, "name": "Natural Light", "icon": "sun" },
        { "id": 8, "name": "Power Outlets (4+)", "icon": "power" },
        { "id": 10, "name": "Coffee Machine", "icon": "coffee" }
      ],
      "currentStatus": "available"
    }
  ]
}
```

`currentStatus` values: `"available"` | `"occupied"` | `"upcoming"` (booked within next 2 hrs) | `"maintenance"`

---

**GET /api/spaces/:id**

Response (200):
```json
{
  "data": {
    "id": 1,
    "name": "Circuit -- Hot Desk A1",
    "floor": { "id": 1, "name": "The Grid", "floor_number": 1 },
    "spaceType": { "id": 1, "name": "Hot Desk", "icon": "desk" },
    "capacity": 1,
    "hourlyRate": "5.00",
    "isAvailable": true,
    "positionX": 50,
    "positionY": 100,
    "width": 100,
    "height": 60,
    "shape": "rect",
    "amenities": [
      { "id": 7, "name": "Natural Light", "icon": "sun" },
      { "id": 8, "name": "Power Outlets (4+)", "icon": "power" },
      { "id": 10, "name": "Coffee Machine", "icon": "coffee" }
    ],
    "currentStatus": "available"
  }
}
```

Error (404): `{ "error": { "code": "SPACE_NOT_FOUND", "message": "Space not found" } }`

---

**GET /api/spaces/:id/availability**

Query Parameters:
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| date | string (YYYY-MM-DD) | today | The date to check availability |
| week | boolean | false | If true, return 7 days starting from date |

Response (200) -- Day view:
```json
{
  "data": {
    "spaceId": 1,
    "date": "2026-02-11",
    "operatingHours": { "start": "06:00", "end": "22:00" },
    "bookings": [
      {
        "id": 1,
        "startTime": "2026-02-11T09:00:00Z",
        "endTime": "2026-02-11T12:00:00Z",
        "status": "in_progress"
      }
    ],
    "availableSlots": [
      { "startTime": "2026-02-11T06:00:00Z", "endTime": "2026-02-11T09:00:00Z" },
      { "startTime": "2026-02-11T12:00:00Z", "endTime": "2026-02-11T22:00:00Z" }
    ]
  }
}
```

Response (200) -- Week view (`?week=true`):
```json
{
  "data": {
    "spaceId": 1,
    "startDate": "2026-02-11",
    "endDate": "2026-02-17",
    "days": [
      {
        "date": "2026-02-11",
        "bookingCount": 2,
        "bookedHours": 6,
        "availableHours": 10,
        "bookings": [
          { "startTime": "2026-02-11T09:00:00Z", "endTime": "2026-02-11T12:00:00Z" }
        ]
      }
    ]
  }
}
```

---

**GET /api/floors**

Response (200):
```json
{
  "data": [
    { "id": 1, "name": "The Grid", "floorNumber": 1, "description": "Collaborative and social work environment..." },
    { "id": 2, "name": "The Vault", "floorNumber": 2, "description": "Focused and premium workspace..." }
  ]
}
```

---

**GET /api/floors/:id/map**

Response (200):
```json
{
  "data": {
    "floor": { "id": 1, "name": "The Grid", "floorNumber": 1 },
    "spaces": [
      {
        "id": 1,
        "name": "Circuit -- Hot Desk A1",
        "spaceType": { "id": 1, "name": "Hot Desk", "icon": "desk" },
        "capacity": 1,
        "hourlyRate": "5.00",
        "positionX": 50,
        "positionY": 100,
        "width": 100,
        "height": 60,
        "shape": "rect",
        "currentStatus": "available",
        "nextAvailable": null
      }
    ]
  }
}
```

`nextAvailable`: ISO timestamp of when the space becomes available (null if currently available).

---

#### 12.3.3 Bookings Endpoints

**POST /api/bookings**

Headers: `x-session-id: <uuid>`

Request Body:
```json
{
  "spaceId": 15,
  "date": "2026-02-11",
  "startTime": "14:00",
  "endTime": "16:00",
  "guestName": "Jane Doe",
  "guestEmail": "jane@example.com",
  "guestPhone": "5551234567",
  "guestCompany": "Acme Corp",
  "referralSource": "Google",
  "specialRequests": "Near a window please",
  "addons": [1, 4],
  "promoCode": "FIRSTVISIT"
}
```

Validation:
- `spaceId`: required, integer, must exist and be available (is_available = true)
- `date`: required, YYYY-MM-DD, must be today or within next 14 days
- `startTime`: required, HH:MM in 30-min increments, within 06:00-22:00, must be in future if today
- `endTime`: required, HH:MM in 30-min increments, within 06:00-22:00, must be > startTime, duration 1-8 hrs
- `guestName`: required, string, min 2 chars
- `guestEmail`: required, valid email format
- `guestPhone`: optional, 7-15 digits
- `guestCompany`: optional, string
- `referralSource`: optional, one of: "Word of mouth", "Social media", "Google", "Referral", "Other"
- `addons`: optional, array of addon_type_id integers
- `promoCode`: optional, string

Response (201):
```json
{
  "data": {
    "id": 42,
    "bookingRef": "ND-20260211-0001",
    "space": { "id": 15, "name": "Sync -- Meeting Room 1A", "spaceType": "Meeting Room", "floor": "The Grid" },
    "date": "2026-02-11",
    "startTime": "2026-02-11T14:00:00Z",
    "endTime": "2026-02-11T16:00:00Z",
    "durationHours": 2,
    "basePrice": "50.00",
    "addons": [
      { "id": 1, "name": "Catering package -- coffee & snacks", "price": "15.00" },
      { "id": 4, "name": "Parking pass", "price": "8.00" }
    ],
    "addonTotal": "23.00",
    "discountAmount": "10.00",
    "promoCode": "FIRSTVISIT",
    "totalPrice": "63.00",
    "status": "confirmed",
    "guestName": "Jane Doe",
    "guestEmail": "jane@example.com",
    "createdAt": "2026-02-11T13:45:00Z"
  }
}
```

Error (409 -- conflict):
```json
{ "error": { "code": "TIME_SLOT_UNAVAILABLE", "message": "This time slot is no longer available. Please choose another time." } }
```

Error (400 -- validation):
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "guestEmail": "Valid email address is required" } } }
```

Error (400 -- space maintenance):
```json
{ "error": { "code": "SPACE_UNAVAILABLE", "message": "This space is currently unavailable for booking." } }
```

---

**GET /api/bookings/:id**

Headers: `x-session-id: <uuid>` (optional but used to verify ownership)

Response (200):
```json
{
  "data": {
    "id": 42,
    "bookingRef": "ND-20260211-0001",
    "space": { "id": 15, "name": "Sync -- Meeting Room 1A", "spaceType": "Meeting Room", "floor": "The Grid", "floorNumber": 1 },
    "date": "2026-02-11",
    "startTime": "2026-02-11T14:00:00Z",
    "endTime": "2026-02-11T16:00:00Z",
    "durationHours": 2,
    "basePrice": "50.00",
    "addons": [
      { "id": 1, "name": "Catering package -- coffee & snacks", "price": "15.00" },
      { "id": 4, "name": "Parking pass", "price": "8.00" }
    ],
    "addonTotal": "23.00",
    "discountAmount": "10.00",
    "promoCode": "FIRSTVISIT",
    "totalPrice": "63.00",
    "status": "confirmed",
    "guestName": "Jane Doe",
    "guestEmail": "jane@example.com",
    "guestPhone": "5551234567",
    "guestCompany": "Acme Corp",
    "referralSource": "Google",
    "specialRequests": "Near a window please",
    "createdAt": "2026-02-11T13:45:00Z"
  }
}
```

---

**GET /api/bookings/ref/:ref**

Same response shape as GET /api/bookings/:id. Looks up by booking_ref string (e.g., `ND-20260211-0001`).

---

**PATCH /api/bookings/:id/cancel**

Headers: `x-session-id: <uuid>`

Request Body: none

Response (200):
```json
{
  "data": {
    "id": 42,
    "bookingRef": "ND-20260211-0001",
    "status": "cancelled",
    "updatedAt": "2026-02-11T14:00:00Z"
  }
}
```

Error (400): `{ "error": { "code": "CANNOT_CANCEL", "message": "Only bookings with status 'confirmed' can be cancelled." } }`
Error (403): `{ "error": { "code": "NOT_YOUR_BOOKING", "message": "This booking does not belong to your session." } }`

---

#### 12.3.4 Sessions Endpoints

**POST /api/sessions**

Request Body: none

Response (201):
```json
{
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "createdAt": "2026-02-11T10:00:00Z",
    "expiresAt": "2026-02-11T12:00:00Z"
  }
}
```

---

**GET /api/sessions/:id**

Response (200):
```json
{
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "createdAt": "2026-02-11T10:00:00Z",
    "expiresAt": "2026-02-11T12:00:00Z",
    "isExpired": false
  }
}
```

Error (404): `{ "error": { "code": "SESSION_NOT_FOUND", "message": "Session not found or expired." } }`

---

**GET /api/sessions/:id/bookings**

Response (200):
```json
{
  "data": [
    {
      "id": 42,
      "bookingRef": "ND-20260211-0001",
      "space": { "id": 15, "name": "Sync -- Meeting Room 1A", "spaceType": "Meeting Room", "floor": "The Grid" },
      "date": "2026-02-11",
      "startTime": "2026-02-11T14:00:00Z",
      "endTime": "2026-02-11T16:00:00Z",
      "durationHours": 2,
      "totalPrice": "63.00",
      "status": "confirmed",
      "guestName": "Jane Doe",
      "createdAt": "2026-02-11T13:45:00Z"
    }
  ]
}
```

---

#### 12.3.5 Promo Code Endpoint

**POST /api/promo/validate**

Headers: `x-session-id: <uuid>`

Request Body:
```json
{
  "code": "FIRSTVISIT",
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "spaceType": "Hot Desk",
  "baseAmount": 50.00
}
```

Response (200 -- valid):
```json
{
  "data": {
    "valid": true,
    "code": "FIRSTVISIT",
    "discountType": "percentage",
    "discountValue": 20,
    "discountAmount": "10.00",
    "message": "FIRSTVISIT applied -- 20% off!"
  }
}
```

Response (200 -- invalid code):
```json
{
  "data": {
    "valid": false,
    "code": "BADCODE",
    "error": "INVALID_CODE",
    "message": "Invalid promo code"
  }
}
```

Response (200 -- already used):
```json
{
  "data": {
    "valid": false,
    "code": "FIRSTVISIT",
    "error": "ALREADY_USED",
    "message": "This promo code has already been used"
  }
}
```

Response (200 -- wrong space type):
```json
{
  "data": {
    "valid": false,
    "code": "TEAMDAY",
    "error": "WRONG_SPACE_TYPE",
    "message": "This promo code is only valid for Meeting Room and Event Space bookings"
  }
}
```

---

#### 12.3.6 Admin Bookings Endpoints

**GET /api/admin/bookings**

Query Parameters:
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | - | Comma-separated statuses (e.g., "confirmed,checked_in") |
| floor | string | - | Floor ID |
| space_type | string | - | Space type ID |
| date_from | string (YYYY-MM-DD) | - | Filter bookings from this date |
| date_to | string (YYYY-MM-DD) | - | Filter bookings to this date |
| search | string | - | Search booking ref or guest name |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

Response (200):
```json
{
  "data": [
    {
      "id": 1,
      "bookingRef": "ND-20260211-0001",
      "guestName": "Alex Chen",
      "guestEmail": "alex@example.com",
      "space": { "id": 1, "name": "Circuit -- Hot Desk A1", "spaceType": "Hot Desk", "floor": "The Grid", "floorNumber": 1 },
      "date": "2026-02-11",
      "startTime": "2026-02-11T09:00:00Z",
      "endTime": "2026-02-11T12:00:00Z",
      "durationHours": 3,
      "totalPrice": "23.00",
      "status": "in_progress",
      "addons": [{ "name": "Parking pass", "price": "8.00" }],
      "createdAt": "2026-02-11T08:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 10,
    "totalPages": 1
  }
}
```

---

**PATCH /api/admin/bookings/:id/status**

Request Body:
```json
{
  "status": "checked_in"
}
```

Valid status values: `confirmed`, `checked_in`, `in_progress`, `completed`, `cancelled`, `no_show`

Response (200):
```json
{
  "data": {
    "id": 1,
    "bookingRef": "ND-20260211-0001",
    "status": "checked_in",
    "updatedAt": "2026-02-11T10:05:00Z"
  }
}
```

Error (400): `{ "error": { "code": "INVALID_STATUS", "message": "Invalid status value." } }`
Error (404): `{ "error": { "code": "BOOKING_NOT_FOUND", "message": "Booking not found." } }`

---

#### 12.3.7 Admin Spaces Endpoints

**GET /api/admin/spaces**

Response (200):
```json
{
  "data": [
    {
      "id": 1,
      "name": "Circuit -- Hot Desk A1",
      "spaceType": { "id": 1, "name": "Hot Desk" },
      "floor": { "id": 1, "name": "The Grid", "floorNumber": 1 },
      "capacity": 1,
      "hourlyRate": "5.00",
      "isAvailable": true,
      "amenities": [
        { "id": 7, "name": "Natural Light" },
        { "id": 8, "name": "Power Outlets (4+)" },
        { "id": 10, "name": "Coffee Machine" }
      ],
      "activeBookingCount": 1,
      "todayBookingCount": 2
    }
  ]
}
```

---

**PATCH /api/admin/spaces/:id**

Request Body (all fields optional):
```json
{
  "name": "Circuit -- Hot Desk A1 (Updated)",
  "hourlyRate": 6.00,
  "capacity": 2,
  "isAvailable": false,
  "amenityIds": [1, 7, 8, 10]
}
```

Response (200):
```json
{
  "data": {
    "id": 1,
    "name": "Circuit -- Hot Desk A1 (Updated)",
    "hourlyRate": "6.00",
    "capacity": 2,
    "isAvailable": false,
    "amenities": [
      { "id": 1, "name": "External Monitor" },
      { "id": 7, "name": "Natural Light" },
      { "id": 8, "name": "Power Outlets (4+)" },
      { "id": 10, "name": "Coffee Machine" }
    ],
    "updatedAt": "2026-02-11T10:30:00Z"
  }
}
```

---

**GET /api/admin/spaces/:id/bookings**

Returns upcoming bookings for a space (next 24 hours).

Response (200):
```json
{
  "data": [
    {
      "id": 1,
      "bookingRef": "ND-20260211-0001",
      "guestName": "Alex Chen",
      "startTime": "2026-02-11T09:00:00Z",
      "endTime": "2026-02-11T12:00:00Z",
      "status": "in_progress"
    }
  ]
}
```

---

#### 12.3.8 Admin Analytics Endpoints

**GET /api/admin/analytics/overview**

Response (200):
```json
{
  "data": {
    "activeBookingsNow": 3,
    "totalBookingsToday": 8,
    "revenueToday": "485.00",
    "occupancyRate": 9.38,
    "avgDurationHours": 2.75,
    "totalAvailableSpaces": 32,
    "timestamp": "2026-02-11T10:30:00Z"
  }
}
```

---

**GET /api/admin/analytics/bookings-chart**

Response (200):
```json
{
  "data": [
    { "date": "2026-02-05", "count": 12 },
    { "date": "2026-02-06", "count": 8 },
    { "date": "2026-02-07", "count": 15 },
    { "date": "2026-02-08", "count": 5 },
    { "date": "2026-02-09", "count": 3 },
    { "date": "2026-02-10", "count": 10 },
    { "date": "2026-02-11", "count": 8 }
  ]
}
```

---

**GET /api/admin/analytics/revenue-chart**

Response (200):
```json
{
  "data": [
    { "date": "2026-02-05", "revenue": "1250.00" },
    { "date": "2026-02-06", "revenue": "890.00" },
    { "date": "2026-02-07", "revenue": "1650.00" },
    { "date": "2026-02-08", "revenue": "450.00" },
    { "date": "2026-02-09", "revenue": "320.00" },
    { "date": "2026-02-10", "revenue": "1100.00" },
    { "date": "2026-02-11", "revenue": "485.00" }
  ]
}
```

---

**GET /api/admin/analytics/popular-spaces**

Response (200):
```json
{
  "data": [
    { "spaceId": 15, "spaceName": "Sync -- Meeting Room 1A", "bookingCount": 12 },
    { "spaceId": 29, "spaceName": "Protocol -- Meeting Room 2B", "bookingCount": 10 },
    { "spaceId": 9, "spaceName": "Terminal -- Dedicated Desk C1", "bookingCount": 8 }
  ]
}
```

---

**GET /api/admin/analytics/peak-hours**

Response (200):
```json
{
  "data": [
    { "dayOfWeek": 0, "hour": 9, "count": 5 },
    { "dayOfWeek": 0, "hour": 10, "count": 8 },
    { "dayOfWeek": 1, "hour": 9, "count": 3 }
  ]
}
```

`dayOfWeek`: 0 = Sunday, 1 = Monday, ..., 6 = Saturday. `hour`: 6-21 (representing 06:00-21:00 start hours).

---

**GET /api/admin/analytics/floor-comparison**

Response (200):
```json
{
  "data": [
    {
      "floorId": 1,
      "floorName": "The Grid",
      "occupancyPct": 11.76,
      "totalRevenue": "285.00",
      "totalBookings": 5,
      "avgDurationHours": 2.5
    },
    {
      "floorId": 2,
      "floorName": "The Vault",
      "occupancyPct": 6.67,
      "totalRevenue": "200.00",
      "totalBookings": 3,
      "avgDurationHours": 3.0
    }
  ]
}
```

---

**GET /api/admin/analytics/space-type-breakdown**

Response (200):
```json
{
  "data": [
    { "spaceType": "Hot Desk", "count": 3, "percentage": 30.0 },
    { "spaceType": "Meeting Room", "count": 4, "percentage": 40.0 },
    { "spaceType": "Dedicated Desk", "count": 1, "percentage": 10.0 },
    { "spaceType": "Private Office", "count": 1, "percentage": 10.0 },
    { "spaceType": "Event Space", "count": 1, "percentage": 10.0 }
  ]
}
```

---

#### 12.3.9 Health Endpoint

**GET /api/health**

Response (200):
```json
{
  "status": "ok",
  "timestamp": "2026-02-11T10:30:00Z",
  "uptime": 3600
}
```

---

### 12.4 Key Algorithms

#### 12.4.1 Time-Slot Conflict Detection

Used when creating a booking to prevent double-booking. Wrapped in a transaction with row-level locking.

```sql
-- Step 1: Acquire advisory lock on the space to prevent race conditions
BEGIN;

-- Step 2: Check for overlapping bookings
SELECT COUNT(*) AS conflict_count
FROM bookings
WHERE space_id = $1
  AND booking_date = $2
  AND status NOT IN ('cancelled', 'no_show')
  AND start_time < $4   -- $4 = proposed end_time
  AND end_time > $3;    -- $3 = proposed start_time

-- If conflict_count > 0, ROLLBACK and return 409.
-- If conflict_count = 0, proceed to insert:

-- Step 3: Generate booking reference
SELECT COALESCE(MAX(CAST(SUBSTRING(booking_ref FROM 13) AS INTEGER)), 0) + 1 AS next_seq
FROM bookings
WHERE booking_date = $2;
-- Format: 'ND-' || TO_CHAR($2, 'YYYYMMDD') || '-' || LPAD(next_seq::text, 4, '0')

-- Step 4: Insert the booking
INSERT INTO bookings (
    booking_ref, guest_session_id, space_id, booking_date,
    start_time, end_time, duration_hours, base_price,
    addon_total, discount_amount, total_price, status,
    guest_name, guest_email, guest_phone, guest_company,
    referral_source, special_requests
) VALUES ($booking_ref, $session_id, $space_id, $date,
    $start, $end, $duration, $base_price,
    $addon_total, $discount, $total, 'confirmed',
    $name, $email, $phone, $company,
    $referral, $requests)
RETURNING *;

-- Step 5: Insert booking_addons
INSERT INTO booking_addons (booking_id, addon_type_id, price)
VALUES ($booking_id, $addon_id, $addon_price);

-- Step 6: If promo was used, insert promo_usage
INSERT INTO promo_usage (promo_code_id, booking_id, guest_session_id, discount_applied)
VALUES ($promo_id, $booking_id, $session_id, $discount_amount);

COMMIT;
```

#### 12.4.2 Session Cleanup

Runs every 15 minutes via node-cron. The `ON DELETE CASCADE` on guest_sessions handles all dependent data.

```sql
-- Main cleanup: delete expired sessions (cascades to bookings, booking_addons, promo_usage)
DELETE FROM guest_sessions
WHERE expires_at < NOW()
  AND id != $demo_session_id;  -- Preserve the demo session

-- Count deleted for logging
-- Returns count of deleted sessions
```

**Demo session preservation strategy**: The seed script creates a demo session with `expires_at` set to 24 hours from creation. The cleanup job skips this specific session ID. If the demo session eventually expires, the seed script can be re-run, or the cleanup job can check if fewer than 5 active bookings remain and re-seed.

#### 12.4.3 Analytics Aggregation Queries

**Active Bookings Now**:
```sql
SELECT COUNT(*) AS active_count
FROM bookings b
JOIN guest_sessions gs ON b.guest_session_id = gs.id
WHERE b.status IN ('checked_in', 'in_progress')
  AND b.start_time <= NOW()
  AND b.end_time > NOW();
```

**Total Bookings Today**:
```sql
SELECT COUNT(*) AS today_count
FROM bookings b
JOIN guest_sessions gs ON b.guest_session_id = gs.id
WHERE b.booking_date = CURRENT_DATE
  AND b.status != 'cancelled';
```

**Revenue Today**:
```sql
SELECT COALESCE(SUM(b.total_price), 0) AS revenue
FROM bookings b
JOIN guest_sessions gs ON b.guest_session_id = gs.id
WHERE b.booking_date = CURRENT_DATE
  AND b.status != 'cancelled';
```

**Occupancy Rate**:
```sql
SELECT
  ROUND(
    (COUNT(DISTINCT b.space_id)::DECIMAL /
     (SELECT COUNT(*) FROM spaces WHERE is_available = TRUE)) * 100, 2
  ) AS occupancy_pct
FROM bookings b
JOIN guest_sessions gs ON b.guest_session_id = gs.id
WHERE b.status IN ('checked_in', 'in_progress')
  AND b.start_time <= NOW()
  AND b.end_time > NOW();
```

**Average Booking Duration Today**:
```sql
SELECT COALESCE(AVG(b.duration_hours), 0) AS avg_duration
FROM bookings b
JOIN guest_sessions gs ON b.guest_session_id = gs.id
WHERE b.booking_date = CURRENT_DATE
  AND b.status != 'cancelled';
```

**Bookings Per Day (Last 7 Days)**:
```sql
SELECT d.date, COALESCE(COUNT(b.id), 0) AS count
FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') AS d(date)
LEFT JOIN bookings b ON b.booking_date = d.date
  AND b.status != 'cancelled'
  AND EXISTS (SELECT 1 FROM guest_sessions gs WHERE gs.id = b.guest_session_id)
GROUP BY d.date
ORDER BY d.date;
```

**Revenue Per Day (Last 7 Days)**:
```sql
SELECT d.date, COALESCE(SUM(b.total_price), 0) AS revenue
FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') AS d(date)
LEFT JOIN bookings b ON b.booking_date = d.date
  AND b.status != 'cancelled'
  AND EXISTS (SELECT 1 FROM guest_sessions gs WHERE gs.id = b.guest_session_id)
GROUP BY d.date
ORDER BY d.date;
```

**Top 10 Most-Booked Spaces**:
```sql
SELECT s.id AS space_id, s.name AS space_name, COUNT(b.id) AS booking_count
FROM spaces s
LEFT JOIN bookings b ON b.space_id = s.id
  AND b.status != 'cancelled'
  AND EXISTS (SELECT 1 FROM guest_sessions gs WHERE gs.id = b.guest_session_id)
GROUP BY s.id, s.name
ORDER BY booking_count DESC
LIMIT 10;
```

**Peak Hours Heatmap**:
```sql
SELECT
  EXTRACT(DOW FROM b.start_time)::INTEGER AS day_of_week,
  EXTRACT(HOUR FROM b.start_time)::INTEGER AS hour,
  COUNT(*) AS count
FROM bookings b
JOIN guest_sessions gs ON b.guest_session_id = gs.id
WHERE b.status != 'cancelled'
GROUP BY day_of_week, hour
ORDER BY day_of_week, hour;
```

**Floor Comparison**:
```sql
SELECT
  f.id AS floor_id,
  f.name AS floor_name,
  ROUND(
    (COUNT(DISTINCT CASE WHEN b.status IN ('checked_in', 'in_progress')
          AND b.start_time <= NOW() AND b.end_time > NOW() THEN b.space_id END)::DECIMAL /
     NULLIF(COUNT(DISTINCT s.id), 0)) * 100, 2
  ) AS occupancy_pct,
  COALESCE(SUM(CASE WHEN b.status != 'cancelled' THEN b.total_price ELSE 0 END), 0) AS total_revenue,
  COUNT(CASE WHEN b.status != 'cancelled' THEN b.id END) AS total_bookings,
  COALESCE(AVG(CASE WHEN b.status != 'cancelled' THEN b.duration_hours END), 0) AS avg_duration
FROM floors f
JOIN spaces s ON s.floor_id = f.id AND s.is_available = TRUE
LEFT JOIN bookings b ON b.space_id = s.id
  AND EXISTS (SELECT 1 FROM guest_sessions gs WHERE gs.id = b.guest_session_id)
GROUP BY f.id, f.name
ORDER BY f.id;
```

**Space Type Breakdown**:
```sql
SELECT
  st.name AS space_type,
  COUNT(b.id) AS count,
  ROUND(COUNT(b.id)::DECIMAL / NULLIF(SUM(COUNT(b.id)) OVER(), 0) * 100, 1) AS percentage
FROM space_types st
LEFT JOIN spaces s ON s.space_type_id = st.id
LEFT JOIN bookings b ON b.space_id = s.id
  AND b.status != 'cancelled'
  AND EXISTS (SELECT 1 FROM guest_sessions gs WHERE gs.id = b.guest_session_id)
GROUP BY st.id, st.name
ORDER BY count DESC;
```

#### 12.4.4 Promo Code Application Logic

```
function validatePromoCode(code, sessionId, spaceType, baseAmount):
  1. Look up promo code: SELECT * FROM promo_codes WHERE code = UPPER(code) AND is_active = TRUE
     - If not found: return { valid: false, error: "INVALID_CODE", message: "Invalid promo code" }

  2. Check space type applicability:
     - If promo.applicable_space_types IS NOT NULL AND spaceType NOT IN promo.applicable_space_types:
       return { valid: false, error: "WRONG_SPACE_TYPE", message: "This promo code is only valid for [types] bookings" }

  3. Check single-use per session:
     - SELECT COUNT(*) FROM promo_usage WHERE promo_code_id = promo.id AND guest_session_id = sessionId
     - If count > 0: return { valid: false, error: "ALREADY_USED", message: "This promo code has already been used" }

  4. Calculate discount:
     - If discount_type = 'percentage': discountAmount = baseAmount * (discount_value / 100)
     - If discount_type = 'fixed': discountAmount = discount_value
     - discountAmount = MIN(discountAmount, baseAmount + addonTotal)  // Cannot exceed total
     - Round to 2 decimal places

  5. Return { valid: true, discountType, discountValue, discountAmount, message: "[CODE] applied -- [description]!" }
```

#### 12.4.5 Booking Reference Generation

```
function generateBookingRef(bookingDate):
  1. Query: SELECT COUNT(*) FROM bookings WHERE booking_date = bookingDate
  2. nextSeq = count + 1
  3. ref = 'ND-' + formatDate(bookingDate, 'YYYYMMDD') + '-' + padStart(nextSeq, 4, '0')
  4. Return ref
```

Note: This runs inside the booking creation transaction to prevent duplicate refs.

#### 12.4.6 Space Current Status Calculation

```sql
-- For each space, determine its current status for the floor map / browse page
SELECT
  s.id,
  s.name,
  CASE
    WHEN s.is_available = FALSE THEN 'maintenance'
    WHEN EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.space_id = s.id
        AND b.status NOT IN ('cancelled', 'no_show')
        AND b.start_time <= NOW()
        AND b.end_time > NOW()
    ) THEN 'occupied'
    WHEN EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.space_id = s.id
        AND b.status NOT IN ('cancelled', 'no_show')
        AND b.start_time > NOW()
        AND b.start_time <= NOW() + INTERVAL '2 hours'
    ) THEN 'upcoming'
    ELSE 'available'
  END AS current_status,
  (
    SELECT MIN(b.end_time)
    FROM bookings b
    WHERE b.space_id = s.id
      AND b.status NOT IN ('cancelled', 'no_show')
      AND b.end_time > NOW()
  ) AS next_available
FROM spaces s;
```

### 12.5 Frontend State Management

#### 12.5.1 State Categories

| Category | Scope | Storage | Description |
|----------|-------|---------|-------------|
| Session ID | Global | localStorage + React Context | Guest session UUID; persists across page refreshes; auto-created on first visit |
| Booking Flow State | Local (BookingWizard) | React useState / useReducer | Multi-step form data: selected space, date/time, guest details, addons, promo; reset on completion or navigation away |
| Filter/Search State | Local (Browse page) | React useState + URL search params | Search text, type filters, floor filter, amenity filters, sort, available-now toggle; synced to URL for shareability |
| Space List Data | Server state | fetch + SWR-like pattern or useEffect polling | Fetched from API; refreshed on filter change |
| Floor Map Data | Server state | fetch + 15s polling | Space positions + statuses; polled every 15 seconds |
| Booking Status | Server state | fetch + 15s polling | Individual booking status; polled on confirmation and my-bookings pages |
| Admin Dashboard Data | Server state | fetch + 15s polling | Bookings feed, space list, analytics; polled every 15 seconds |

#### 12.5.2 Session Management Pattern

```javascript
// lib/session.js (or context/SessionContext.js)
//
// On app mount:
//   1. Check localStorage for 'neondesk_session_id'
//   2. If found, validate via GET /api/sessions/:id
//      - If valid (not expired), use it
//      - If expired/not found, create new session
//   3. If not found, do not create yet (lazy creation)
//      - Session created on first booking flow entry
//
// Session ID injected into API calls via x-session-id header
```

#### 12.5.3 API Client Pattern

```javascript
// lib/api.js
//
// Centralized fetch wrapper:
//   - Base URL from environment variable (NEXT_PUBLIC_API_URL or proxied via /api)
//   - Automatically injects x-session-id header from session context
//   - Parses JSON responses
//   - Throws typed errors for non-2xx responses
//   - Methods: api.get(path, params?), api.post(path, body?), api.patch(path, body?)
//
// Example:
//   const spaces = await api.get('/spaces', { type: '1,4', sort: 'price_asc' });
//   const booking = await api.post('/bookings', { spaceId: 15, ... });
```

#### 12.5.4 Polling Strategy

```javascript
// Custom hook: usePolling(fetchFn, intervalMs = 15000)
//
// - Calls fetchFn immediately on mount
// - Sets up setInterval for subsequent calls
// - Clears interval on unmount
// - Skips if document is hidden (Page Visibility API)
// - Returns { data, loading, error, refresh }
//
// Used in:
//   - FloorMap component (poll /api/floors/:id/map every 15s)
//   - BookingConfirmation (poll /api/bookings/:id every 15s)
//   - MyBookings (poll /api/sessions/:id/bookings every 15s)
//   - AdminBookingsFeed (poll /api/admin/bookings every 15s)
//   - AdminQuickStats (poll /api/admin/analytics/overview every 15s)
```

### 12.6 Data Flow Diagrams

#### 12.6.1 Booking Flow Sequence

```
Customer                    Frontend                      API Server                  Database
   |                           |                              |                          |
   |-- Visit /book/:spaceId -->|                              |                          |
   |                           |-- Check localStorage ------->|                          |
   |                           |   for session_id             |                          |
   |                           |                              |                          |
   |                           |-- [If no session] ---------->|                          |
   |                           |   POST /api/sessions         |-- INSERT guest_sessions->|
   |                           |<-- { id, expiresAt } --------|<-- RETURNING * --------->|
   |                           |-- Store in localStorage      |                          |
   |                           |                              |                          |
   |                           |-- GET /api/spaces/:id ------>|-- SELECT space+amenities>|
   |<-- Render Step 1 ---------|<-- { space details } --------|<-- Results ------------->|
   |                           |                              |                          |
   |-- Select date/time,    -->|                              |                          |
   |   addons, click "Next"    |                              |                          |
   |                           |-- GET /api/spaces/:id/ ----->|-- SELECT bookings ------>|
   |                           |   availability?date=...      |   for conflict check     |
   |                           |<-- { available: true } ------|<-- No conflicts -------->|
   |                           |                              |                          |
   |<-- Render Step 2 ---------|                              |                          |
   |-- Fill guest details,  -->|                              |                          |
   |   click "Next"            |                              |                          |
   |                           |                              |                          |
   |<-- Render Step 3 ---------|                              |                          |
   |                           |                              |                          |
   |-- [Optional] Enter     -->|                              |                          |
   |   promo code, click Apply |-- POST /api/promo/validate ->|-- Validate code, check ->|
   |                           |                              |   usage, calculate       |
   |<-- Show discount ---------|<-- { valid, discount } ------|<-- Results ------------->|
   |                           |                              |                          |
   |-- Fill payment fields,  ->|                              |                          |
   |   click "Confirm Booking" |                              |                          |
   |                           |-- POST /api/bookings ------->|-- BEGIN TRANSACTION ---->|
   |                           |   { spaceId, date, times,    |-- Check conflicts ------>|
   |                           |     guest info, addons,      |-- Generate booking_ref ->|
   |                           |     promoCode }              |-- INSERT booking ------->|
   |                           |                              |-- INSERT addons -------->|
   |                           |                              |-- INSERT promo_usage --->|
   |                           |                              |-- COMMIT --------------->|
   |                           |<-- { booking with ref } -----|<-- RETURNING * --------->|
   |                           |                              |                          |
   |<-- Redirect to ---------->|                              |                          |
   |   /confirmation/:id       |                              |                          |
   |                           |-- GET /api/bookings/:id ---->|-- SELECT booking ------->|
   |<-- Render confirmation -->|<-- { full booking details } -|<-- Results ------------->|
   |                           |                              |                          |
   |                           |-- [Every 15s] -------------->|                          |
   |                           |   GET /api/bookings/:id      |-- SELECT status -------->|
   |<-- Update status tracker -|<-- { status } --------------|<-- Results ------------->|
```

#### 12.6.2 Admin Status Update Flow

```
Admin                       Frontend (Admin)               API Server                  Database
   |                           |                              |                          |
   |-- Click status dropdown ->|                              |                          |
   |   on booking row          |                              |                          |
   |                           |                              |                          |
   |-- Select "Checked In"  ->|                              |                          |
   |                           |-- PATCH /api/admin/ -------->|-- UPDATE bookings ------>|
   |                           |   bookings/:id/status        |   SET status='checked_in'|
   |                           |   { status: "checked_in" }   |   WHERE id = :id         |
   |                           |<-- { id, status, updatedAt }-|<-- RETURNING * --------->|
   |                           |                              |                          |
   |<-- Update status badge -->|                              |                          |
   |   in table row            |                              |                          |
   |                           |                              |                          |
   === Meanwhile, customer polls every 15 seconds: ===        |                          |
   |                           |                              |                          |
Customer                    Frontend (Customer)              |                          |
   |                           |-- GET /api/bookings/:id ---->|-- SELECT status -------->|
   |                           |<-- { status: "checked_in" } -|<-- Results ------------->|
   |<-- Status tracker updates |                              |                          |
   |   to "Checked In"        |                              |                          |
```

#### 12.6.3 Session Lifecycle

```
Time 0:00                Create Session
   |                        POST /api/sessions
   |                        -> INSERT guest_sessions (expires_at = NOW() + 2hrs)
   |                        -> Return session UUID
   |                        -> Store in localStorage
   |
Time 0:05                Customer makes a booking
   |                        POST /api/bookings (x-session-id header)
   |                        -> INSERT booking linked to session
   |
Time 0:30                Customer makes another booking
   |                        POST /api/bookings (x-session-id header)
   |                        -> INSERT booking linked to session
   |
Time 1:00                Customer views bookings
   |                        GET /api/sessions/:id/bookings
   |                        -> Returns both bookings
   |
Time 2:00                Session expires (expires_at reached)
   |                        Session is now stale but still in DB
   |                        API calls with this session_id:
   |                        -> GET /api/sessions/:id returns isExpired: true
   |                        -> Frontend detects expiry, creates new session
   |
Time 2:00-2:15           Cleanup job runs (every 15 minutes)
   |                        DELETE FROM guest_sessions WHERE expires_at < NOW()
   |                        -> CASCADE deletes:
   |                           - All bookings for this session
   |                           - All booking_addons for those bookings
   |                           - All promo_usage for those bookings
   |                        -> Freed time slots become available again
   |
Time 2:15+               Session and all data are gone
                            Customer sees empty state on My Bookings
                            Floor map shows previously-booked spaces as available
```

#### 12.6.4 Cleanup Job Flow

```
node-cron (every 15 min)     API Server                    Database
   |                            |                             |
   |-- Trigger cleanup -------->|                             |
   |                            |-- SELECT COUNT(*) --------->|
   |                            |   FROM guest_sessions       |
   |                            |   WHERE expires_at < NOW()  |
   |                            |<-- count of expired --------|
   |                            |                             |
   |                            |-- DELETE FROM guest_sessions|
   |                            |   WHERE expires_at < NOW()  |
   |                            |   AND id != $demo_session   |
   |                            |<-- deleted count ---------->|
   |                            |                             |
   |                            |-- Log: "Cleaned up N       |
   |                            |   expired sessions"         |
   |                            |                             |
   |                            |-- Check remaining active    |
   |                            |   bookings count            |
   |                            |   SELECT COUNT(*) FROM      |
   |                            |   bookings WHERE status     |
   |                            |   NOT IN ('cancelled',      |
   |                            |   'completed', 'no_show')   |
   |                            |<-- count ------------------->|
   |                            |                             |
   |                            |-- [If count < 5] ---------->|
   |                            |   Re-seed sample bookings   |
   |                            |   to keep demo populated    |
   |                            |                             |
   |<-- Done -------------------|                             |
```

---

*End of Master Requirements Document*
