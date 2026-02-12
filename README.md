# NeonDesk -- Co-Working Space Manager

A full-stack co-working space booking and management demo application with a dark neon aesthetic. Built for live demos and showcases, NeonDesk features interactive floor maps, a 3-step booking flow, and a chart-heavy admin dashboard. All guest data is ephemeral -- sessions expire after 2 hours and cascade-delete all associated bookings, keeping the demo environment clean for every run.

## Features

### Customer-Facing
- **Space browsing** with real-time search, multi-select amenity/type/floor filtering, and sorting (price, capacity, name)
- **Interactive SVG floor maps** with color-coded real-time availability (green = available, amber = upcoming, red = occupied)
- **Calendar/timeline availability views** with day and week modes, date navigation, and current-time marker
- **3-step booking flow** -- Configure (date, time, add-ons) -> Guest Details -> Review & Confirm (promo codes, simulated payment)
- **Live booking status tracker** with a horizontal stepper: Confirmed -> Checked In -> In Progress -> Completed
- **My Bookings page** to view and cancel reservations for the current session

### Admin Dashboard
- **Live bookings feed** with status management (Confirmed, Checked In, In Progress, Completed, Cancelled, No Show)
- **Space management** -- edit details, toggle maintenance mode, view upcoming bookings per space
- **Analytics dashboard** with 7 chart types:
  - Occupancy rate (gauge/donut)
  - Bookings per day (bar chart)
  - Revenue over time (line chart)
  - Popular spaces (horizontal bar)
  - Peak hours heatmap (hour-of-day vs. day-of-week)
  - Floor comparison (Floor 1 vs. Floor 2 stats)
  - Space type breakdown (pie/donut)

### System
- **Guest session system** with automatic 2-hour TTL and cascade cleanup
- **Background cleanup job** runs every 15 minutes to purge expired sessions
- **Responsive design** -- mobile-friendly customer pages with adaptive floor map (list view on small screens)
- **No authentication required** -- anonymous guest sessions for customers, open-access admin panel

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 15, React 19, Tailwind CSS, Recharts, clsx |
| **Backend** | Express.js 4, Node.js 18+ |
| **Database** | PostgreSQL 14+ |
| **Design** | Dark-mode neon aesthetic (cyan `#00e5ff`, green `#39ff14`, amber `#ff9f1c` accents) |

## Prerequisites

- **Node.js** 18 or higher
- **PostgreSQL** 14 or higher
- **npm** (included with Node.js)

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/bhambrick/neondesk.git
cd neondesk
```

### 2. Set up PostgreSQL

```bash
sudo -u postgres psql -c "CREATE DATABASE neondesk;"
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"
```

### 3. Backend setup

```bash
cd backend
cp .env.example .env    # Edit if your PostgreSQL credentials differ
npm install

# Run database migrations
PGPASSWORD=postgres psql -h localhost -U postgres -d neondesk -f src/db/migrations/001_schema.sql

# Seed data (floors, spaces, amenities, promo codes, sample bookings)
node src/db/seed.js

# Start the API server (port 3001)
npm run dev
```

Alternatively, use the built-in setup script:

```bash
npm run setup    # Runs migrations + seed in one step
```

### 4. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

### 5. Open the app

- **Customer site:** [http://localhost:3000](http://localhost:3000)
- **Admin dashboard:** [http://localhost:3000/admin](http://localhost:3000/admin)

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `PGHOST` | `localhost` | PostgreSQL host |
| `PGPORT` | `5432` | PostgreSQL port |
| `PGDATABASE` | `neondesk` | Database name |
| `PGUSER` | `postgres` | Database user |
| `PGPASSWORD` | `postgres` | Database password |
| `DATABASE_URL` | *(unset)* | Full connection string (overrides individual PG vars) |
| `PORT` | `3001` | Backend server port |
| `NODE_ENV` | `development` | Environment mode |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed CORS origins (comma-separated) |
| `SESSION_TTL_HOURS` | `2` | Guest session time-to-live in hours |
| `CLEANUP_INTERVAL_MINUTES` | `15` | Interval for expired session cleanup job |

## Project Structure

```
neondesk/
├── backend/
│   ├── .env.example              # Environment variable template
│   ├── package.json
│   ├── setup.sh                  # Database setup helper script
│   └── src/
│       ├── server.js             # Express app entry point
│       ├── config/
│       │   └── db.js             # PostgreSQL connection pool
│       ├── db/
│       │   ├── migrations/
│       │   │   └── 001_schema.sql  # Database schema
│       │   └── seed.js           # Seed data loader
│       ├── middleware/            # Express middleware (error handling, sessions)
│       ├── routes/
│       │   ├── admin.js          # Admin endpoints (bookings, spaces, analytics)
│       │   ├── bookings.js       # Booking CRUD + session bookings
│       │   ├── promoCodes.js     # Promo code validation
│       │   ├── sessions.js       # Guest session management
│       │   └── spaces.js         # Spaces, floors, availability, floor maps
│       ├── services/
│       │   ├── analyticsService.js   # Analytics queries and aggregations
│       │   ├── bookingService.js     # Booking business logic
│       │   ├── cleanupService.js     # Expired session cleanup job
│       │   ├── promoService.js       # Promo code validation logic
│       │   ├── sessionService.js     # Session creation and management
│       │   └── spaceService.js       # Space queries, availability, floor maps
│       └── utils/
│           └── helpers.js        # Validation and utility functions
├── frontend/
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   ├── public/                   # Static assets
│   └── src/
│       ├── app/
│       │   ├── layout.js         # Root layout with SessionProvider
│       │   ├── page.js           # Home page (space browsing)
│       │   ├── admin/
│       │   │   └── page.js       # Admin dashboard
│       │   ├── book/
│       │   │   └── [spaceId]/
│       │   │       └── page.js   # 3-step booking flow
│       │   ├── booking/
│       │   │   └── [id]/
│       │   │       └── page.js   # Booking confirmation & status tracker
│       │   ├── floor-map/
│       │   │   └── page.js       # Interactive floor maps
│       │   └── my-bookings/
│       │       └── page.js       # Session bookings list
│       ├── components/
│       │   ├── AdminAnalytics.jsx    # Analytics charts (7 chart types)
│       │   ├── BookingWizard.jsx     # Multi-step booking form
│       │   ├── EmptyState.jsx        # Empty state display
│       │   ├── FilterBar.jsx         # Search, filter, and sort controls
│       │   ├── FloorMap.jsx          # Interactive SVG floor map
│       │   ├── Header.jsx            # Site header and navigation
│       │   ├── LoadingSkeleton.jsx   # Loading placeholder
│       │   ├── Modal.jsx             # Reusable modal dialog
│       │   ├── SessionProvider.jsx   # Guest session context provider
│       │   ├── SpaceCard.jsx         # Space listing card
│       │   ├── StatsCard.jsx         # Admin stat metric card
│       │   ├── StatusBadge.jsx       # Color-coded status badge
│       │   └── StatusStepper.jsx     # Booking status progress stepper
│       │   └── TimelineView.jsx      # Day/week availability timeline
│       ├── lib/
│       │   ├── api.js            # Backend API client
│       │   └── utils.js          # Frontend utility functions
│       └── styles/               # Global styles and Tailwind config
└── master.md                     # Master requirements document
```

## Seed Data

The seed script (`backend/src/db/seed.js`) populates the database with demo-ready data:

| Category | Details |
|----------|---------|
| **Floors** | 2 floors -- "The Grid" (Floor 1) and "The Vault" (Floor 2) |
| **Spaces** | 32 bookable spaces across 6 types: Hot Desk, Dedicated Desk, Phone Booth, Meeting Room, Private Office, Event Space |
| **Amenities** | 10 types: Wi-Fi, Power Outlets, Monitor, Whiteboard, Video Conferencing, Printer Access, Standing Desk, Ergonomic Chair, Natural Light, Kitchen Access |
| **Promo Codes** | `FIRSTVISIT` (20% off), `NEONVIP` (15% off), `TEAMDAY` ($10 off meeting rooms) |
| **Sample Bookings** | 10 pre-seeded bookings with various statuses for demo purposes |

## Data Lifecycle

NeonDesk uses an **ephemeral data model** designed for repeatable demos:

1. **Guest sessions** are created automatically when a visitor first interacts with the booking system. Each session has a 2-hour time-to-live (TTL).
2. **Bookings, add-ons, and promo code usage** are all tied to a guest session via foreign keys with `ON DELETE CASCADE`.
3. A **background cleanup job** runs every 15 minutes, deleting all expired sessions. All associated booking data is automatically removed by the cascade.
4. **Seed data** (floors, spaces, amenities, promo codes) is persistent and never affected by cleanup.

This means the database resets itself naturally -- every 2 hours, guest-generated data disappears, leaving a clean environment for the next demo.

## API Endpoints

All endpoints are prefixed with `/api`.

### Spaces & Floors

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/spaces` | List all spaces (supports `?search`, `?type`, `?floor`, `?amenities`, `?sort`, `?availableNow`) |
| `GET` | `/api/spaces/:id` | Get a single space by ID |
| `GET` | `/api/spaces/:id/availability` | Get availability timeline (`?date`, `?week=true`) |
| `GET` | `/api/floors` | List all floors |
| `GET` | `/api/floors/:id/map` | Get floor map data with space positions |

### Bookings

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/bookings` | Create a new booking |
| `GET` | `/api/bookings/:id` | Get booking details by ID |
| `GET` | `/api/bookings/ref/:ref` | Get booking by reference number (e.g., `ND-20260211-0001`) |
| `PATCH` | `/api/bookings/:id/cancel` | Cancel a booking |
| `GET` | `/api/sessions/:sessionId/bookings` | List all bookings for a guest session |

### Sessions

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/sessions` | Create a new guest session |

### Promo Codes

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/promo/validate` | Validate a promo code and calculate discount |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/bookings` | List all bookings with filters |
| `PATCH` | `/api/admin/bookings/:id/status` | Update booking status |
| `GET` | `/api/admin/spaces` | List all spaces for management |
| `PATCH` | `/api/admin/spaces/:id` | Update space details |
| `PUT` | `/api/admin/spaces/:id/availability` | Toggle space maintenance mode |
| `GET` | `/api/admin/spaces/:id/bookings` | Upcoming bookings for a space |
| `GET` | `/api/admin/stats` | Quick stats overview |

### Analytics

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/analytics/overview` | Quick stats (active bookings, occupancy, revenue) |
| `GET` | `/api/admin/analytics/bookings-chart` | Bookings per day (`?days=7`) |
| `GET` | `/api/admin/analytics/revenue-chart` | Revenue per day (`?days=7`) |
| `GET` | `/api/admin/analytics/popular-spaces` | Most-booked spaces (`?limit=10`) |
| `GET` | `/api/admin/analytics/peak-hours` | Booking density heatmap data |
| `GET` | `/api/admin/analytics/floor-comparison` | Floor 1 vs. Floor 2 stats |
| `GET` | `/api/admin/analytics/space-type-breakdown` | Bookings by space type |

### Health

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Server health check with database status |

## License

MIT
