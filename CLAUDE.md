# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run Commands

### Local Development (requires PostgreSQL running on localhost:5432)
```bash
# Backend (port 3001) — auto-reloads on file changes
cd backend && npm install && npm run dev

# Frontend (port 3000) — Next.js dev server
cd frontend && npm install && npm run dev

# Database setup (runs migrations then seeds)
cd backend && npm run setup
```

### Docker (full stack with PostgreSQL)
```bash
docker compose up --build
```

### Production Build
```bash
cd frontend && npm run build   # Next.js standalone output
```

### Lint
```bash
cd frontend && npm run lint    # ESLint via next lint
```

No test framework is configured.

## Architecture

**Stack:** Next.js 15 / React 19 / Tailwind CSS frontend, Express.js backend, PostgreSQL database.

**Backend layers:** Routes (`backend/src/routes/`) → Services (`backend/src/services/`) → DB (`backend/src/config/db.js`). All database operations go through the `query()` or `withTransaction()` helpers in `db.js`, never directly via `pool.query()` in route handlers.

**Frontend routing:** Next.js App Router at `frontend/src/app/`. All API calls go through `frontend/src/lib/api.js` which wraps `fetch` with session header injection (`X-Session-ID`). Shared utilities in `frontend/src/lib/utils.js`.

**Ephemeral data model:** Guest sessions have a 2-hour TTL. Bookings, booking_addons, and promo_usage cascade-delete when sessions expire. A cron job in `cleanupService.js` runs every 15 minutes. Floors, spaces, amenities, addon_types, and promo_codes are persistent.

**Database schema:** Single migration at `backend/src/db/migrations/001_schema.sql`. Server auto-creates the database, runs migrations, and seeds on startup if the schema/data is missing.

## Key Configuration

- **basePath:** Next.js serves under `/neondesk` (set in `next.config.js`). The backend mounts routes at `API_PREFIX` env var (default `/api`, production `/neondesk/api`).
- **CORS:** Backend reads `CORS_ORIGINS` env var (comma-separated).
- **SSL:** Set `PGSSL=true` for RDS connections — adds `ssl: { rejectUnauthorized: false }` to the pg pool.
- **Session header:** Frontend sends `X-Session-ID` on every request; backend extracts it via `sessionMiddleware.js`.

## Deployment

AWS ECS Fargate behind an ALB with path-based routing (`/neondesk/api/*` → backend, `/neondesk/*` → frontend). CloudFront distribution `E3OLWEZY9WOQIJ` (laterisgrp.com) forwards `/neondesk*` to the ALB origin. Infrastructure configs and provisioning script are in `infrastructure/`.

**ECR repos:** `neondesk-backend`, `neondesk-frontend` in us-east-1, account 326884876335.

## Design System

Dark neon theme. Primary colors: cyan `#00f0ff`, green `#39ff14`, amber `#ff9f1c`, red `#ff3366`. Background: `#0a0a0f` / `#12121a`. Glass-morphism panels with `backdrop-blur`. Custom Tailwind config with glow shadows, neon animations, and responsive grid breakpoints defined in `frontend/tailwind.config.js`.

## Common Pitfalls

- **Timezone:** Date utilities in `utils.js` must use local date components (`getFullYear`/`getMonth`/`getDate`), not `toISOString()` which returns UTC. The time slot filtering in `isTimePastToday()` uses local time.
- **Booking conflicts:** `bookingService.checkConflicts()` uses `SELECT ... FOR UPDATE` row locking — do not use aggregates (`COUNT(*)`) with `FOR UPDATE` in PostgreSQL.
- **Tailwind arbitrary values:** Neon glow shadows are defined as custom utilities, not arbitrary values. Use `shadow-glow-cyan` not `shadow-glow-cyan/20`.
