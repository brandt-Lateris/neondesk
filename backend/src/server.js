// =============================================================
// NeonDesk -- Express Server Entry Point
// =============================================================

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

// Database
const { testConnection, query, closePool } = require('./config/db');

// Middleware
const { errorHandler } = require('./middleware/errorHandler');
const { sessionMiddleware } = require('./middleware/sessionMiddleware');

// Cleanup service
const { startCleanupJob, stopCleanupJob, cleanupExpiredSessions } = require('./services/cleanupService');

// Route modules
const spacesRoutes = require('./routes/spaces');
const bookingsRoutes = require('./routes/bookings');
const sessionsRoutes = require('./routes/sessions');
const promoCodesRoutes = require('./routes/promoCodes');
const adminRoutes = require('./routes/admin');

// -----------------------------------------------------------------
// App Setup
// -----------------------------------------------------------------
const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3001;

// -----------------------------------------------------------------
// Global Middleware
// -----------------------------------------------------------------

// CORS
const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map(s => s.trim());
app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-session-id'],
}));

// JSON body parsing
app.use(express.json());

// Request logging
app.use((req, _res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
});

// Session extraction (adds req.sessionId from X-Session-ID header)
app.use(sessionMiddleware);

// -----------------------------------------------------------------
// Mount Routes
// -----------------------------------------------------------------

// API_PREFIX controls the primary mount point. In production behind the ALB,
// requests arrive at /neondesk/api/* (ALB does not strip the path prefix).
// Default is '/api' for local development.
const apiPrefix = process.env.API_PREFIX || '/api';

function mountRoutes(prefix) {
  app.use(prefix, spacesRoutes);
  app.use(prefix, bookingsRoutes);
  app.use(prefix, sessionsRoutes);
  app.use(prefix, promoCodesRoutes);
  app.use(prefix, adminRoutes);
}

// Mount at the configured prefix (e.g. '/neondesk/api' in production)
mountRoutes(apiPrefix);

// Also mount at '/api' for backwards compatibility, health checks, and local dev
// (only if the prefix is different from '/api')
if (apiPrefix !== '/api') {
  mountRoutes('/api');
}

// -----------------------------------------------------------------
// 404 Handler -- Catch unmatched routes
// -----------------------------------------------------------------
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
});

if (apiPrefix !== '/api') {
  app.use(`${apiPrefix}/*`, (req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.originalUrl} not found`,
      },
    });
  });
}

// -----------------------------------------------------------------
// Global Error Handler
// -----------------------------------------------------------------
app.use(errorHandler);

// -----------------------------------------------------------------
// Database Initialization
// -----------------------------------------------------------------

/**
 * Run database migrations (execute 001_schema.sql).
 */
async function runMigrations() {
  try {
    const migrationPath = path.join(__dirname, 'db', 'migrations', '001_schema.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    await query(sql);
    console.log('[DB] Migrations completed successfully');
  } catch (err) {
    console.error('[DB] Migration error:', err.message);
    throw err;
  }
}

/**
 * Check if the database has been seeded (floors table has data).
 */
async function isDatabaseSeeded() {
  try {
    const result = await query('SELECT COUNT(*)::int AS cnt FROM floors');
    return result.rows[0].cnt > 0;
  } catch (_err) {
    return false;
  }
}

/**
 * Run seed data if the database is empty.
 */
async function runSeedIfNeeded() {
  const seeded = await isDatabaseSeeded();
  if (seeded) {
    console.log('[DB] Database already seeded, skipping seed.');
    return;
  }
  console.log('[DB] Database empty, running seed...');
  const { seed } = require('./db/seed');
  await seed();
}

/**
 * Ensure the target database exists by connecting to the default 'postgres' database.
 */
async function ensureDatabaseExists() {
  const dbName = process.env.PGDATABASE || 'neondesk';
  const { Pool } = require('pg');
  const adminPool = new Pool({
    host: process.env.PGHOST || 'localhost',
    port: parseInt(process.env.PGPORT, 10) || 5432,
    database: 'postgres',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
  try {
    const result = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1", [dbName]
    );
    if (result.rows.length === 0) {
      console.log(`[DB] Database '${dbName}' does not exist. Creating...`);
      await adminPool.query(`CREATE DATABASE "${dbName}"`);
      console.log(`[DB] Database '${dbName}' created successfully.`);
    } else {
      console.log(`[DB] Database '${dbName}' already exists.`);
    }
  } finally {
    await adminPool.end();
  }
}

/**
 * Initialize the database: test connection, run migrations if needed, seed if empty.
 */
async function initializeDatabase() {
  // First, ensure the database exists
  try {
    await ensureDatabaseExists();
  } catch (err) {
    console.warn('[DB] Could not auto-create database (non-fatal):', err.message);
  }

  console.log('[DB] Testing database connection...');
  const connected = await testConnection();
  if (!connected) {
    console.error('[DB] Cannot connect to PostgreSQL. Please check your database settings.');
    console.error('[DB] Ensure PostgreSQL is running and the database exists.');
    console.error('[DB] Connection settings: host=%s port=%s database=%s user=%s',
      process.env.PGHOST || 'localhost',
      process.env.PGPORT || '5432',
      process.env.PGDATABASE || 'neondesk',
      process.env.PGUSER || 'postgres'
    );
    process.exit(1);
  }

  // Check if schema exists by checking for the floors table
  try {
    await query('SELECT 1 FROM floors LIMIT 1');
    console.log('[DB] Schema already exists.');
  } catch (_err) {
    console.log('[DB] Schema not found. Running migrations...');
    await runMigrations();
  }

  // Seed if needed
  await runSeedIfNeeded();
}

// -----------------------------------------------------------------
// Start Server
// -----------------------------------------------------------------

let server;

async function start() {
  try {
    // Initialize database
    await initializeDatabase();

    // Run initial cleanup
    try {
      await cleanupExpiredSessions();
    } catch (err) {
      console.warn('[Cleanup] Initial cleanup failed (non-fatal):', err.message);
    }

    // Start the cleanup cron job
    startCleanupJob();

    // Start listening
    server = app.listen(PORT, () => {
      console.log('');
      console.log('==============================================');
      console.log('  NeonDesk API Server');
      console.log('==============================================');
      console.log(`  Status:      RUNNING (PostgreSQL mode)`);
      console.log(`  Port:        ${PORT}`);
      console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`  CORS:        ${corsOrigins.join(', ')}`);
      console.log(`  API Prefix:  ${apiPrefix}`);
      console.log(`  Database:    ${process.env.PGDATABASE || 'neondesk'}@${process.env.PGHOST || 'localhost'}:${process.env.PGPORT || '5432'}`);
      console.log('');
      console.log('  Endpoints:');
      console.log(`    GET    ${apiPrefix}/health`);
      console.log('    GET    /api/spaces');
      console.log('    GET    /api/spaces/:id');
      console.log('    GET    /api/spaces/:id/availability');
      console.log('    GET    /api/floors');
      console.log('    GET    /api/floors/:id/map');
      console.log('    POST   /api/bookings');
      console.log('    GET    /api/bookings/:id');
      console.log('    GET    /api/bookings/ref/:ref');
      console.log('    PATCH  /api/bookings/:id/cancel');
      console.log('    POST   /api/sessions');
      console.log('    GET    /api/sessions/:id');
      console.log('    DELETE /api/sessions/:id');
      console.log('    GET    /api/sessions/:id/bookings');
      console.log('    POST   /api/promo/validate');
      console.log('    GET    /api/admin/bookings');
      console.log('    PATCH  /api/admin/bookings/:id/status');
      console.log('    GET    /api/admin/spaces');
      console.log('    PATCH  /api/admin/spaces/:id');
      console.log('    PUT    /api/admin/spaces/:id/availability');
      console.log('    GET    /api/admin/spaces/:id/bookings');
      console.log('    GET    /api/admin/analytics/overview');
      console.log('    GET    /api/admin/analytics/bookings-chart');
      console.log('    GET    /api/admin/analytics/revenue-chart');
      console.log('    GET    /api/admin/analytics/popular-spaces');
      console.log('    GET    /api/admin/analytics/peak-hours');
      console.log('    GET    /api/admin/analytics/floor-comparison');
      console.log('    GET    /api/admin/analytics/space-type-breakdown');
      console.log('    GET    /api/admin/stats');
      console.log('');
      console.log('==============================================');
      console.log('');
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err.message);
    process.exit(1);
  }
}

// -----------------------------------------------------------------
// Graceful Shutdown
// -----------------------------------------------------------------
async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);

  // Stop the cleanup cron job
  stopCleanupJob();

  // Close the HTTP server
  if (server) {
    server.close(() => {
      console.log('[Server] HTTP server closed.');
    });
  }

  // Close the database pool
  try {
    await closePool();
  } catch (err) {
    console.error('[Server] Error closing database pool:', err.message);
  }

  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Start the server
start();

module.exports = app;
