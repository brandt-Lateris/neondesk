#!/usr/bin/env bash
# =============================================================
# NeonDesk Backend Setup Script
# =============================================================
# Creates the PostgreSQL database, runs migrations, and seeds data.
#
# Usage:
#   chmod +x setup.sh
#   ./setup.sh
#
# Environment variables (optional, with defaults):
#   PGHOST=localhost
#   PGPORT=5432
#   PGDATABASE=neondesk
#   PGUSER=postgres
#   PGPASSWORD=postgres
# =============================================================

set -e

# Load environment variables from .env if it exists
if [ -f "$(dirname "$0")/.env" ]; then
  echo "[Setup] Loading environment from .env file..."
  export $(grep -v '^#' "$(dirname "$0")/.env" | grep -v '^$' | xargs)
fi

# Defaults
DB_HOST="${PGHOST:-localhost}"
DB_PORT="${PGPORT:-5432}"
DB_NAME="${PGDATABASE:-neondesk}"
DB_USER="${PGUSER:-postgres}"
DB_PASS="${PGPASSWORD:-postgres}"

echo "=============================================="
echo "  NeonDesk Database Setup"
echo "=============================================="
echo "  Host:     $DB_HOST"
echo "  Port:     $DB_PORT"
echo "  Database: $DB_NAME"
echo "  User:     $DB_USER"
echo "=============================================="
echo ""

# Check if psql is available
if ! command -v psql &> /dev/null; then
  echo "[Setup] ERROR: psql command not found. Please install PostgreSQL client."
  exit 1
fi

# Check if PostgreSQL is accessible
echo "[Setup] Checking PostgreSQL connection..."
if ! PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -c "SELECT 1" postgres > /dev/null 2>&1; then
  echo "[Setup] ERROR: Cannot connect to PostgreSQL at $DB_HOST:$DB_PORT as $DB_USER"
  echo "[Setup] Please ensure PostgreSQL is running and credentials are correct."
  exit 1
fi
echo "[Setup] PostgreSQL connection OK."

# Create database if it doesn't exist
echo "[Setup] Checking if database '$DB_NAME' exists..."
DB_EXISTS=$(PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" postgres)

if [ "$DB_EXISTS" = "1" ]; then
  echo "[Setup] Database '$DB_NAME' already exists."
else
  echo "[Setup] Creating database '$DB_NAME'..."
  PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -c "CREATE DATABASE $DB_NAME" postgres
  echo "[Setup] Database '$DB_NAME' created."
fi

# Run migrations
echo ""
echo "[Setup] Running migrations..."
MIGRATION_FILE="$(dirname "$0")/src/db/migrations/001_schema.sql"

if [ ! -f "$MIGRATION_FILE" ]; then
  echo "[Setup] ERROR: Migration file not found: $MIGRATION_FILE"
  exit 1
fi

PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$MIGRATION_FILE"
echo "[Setup] Migrations complete."

# Install dependencies if needed
if [ ! -d "$(dirname "$0")/node_modules" ]; then
  echo ""
  echo "[Setup] Installing Node.js dependencies..."
  cd "$(dirname "$0")" && npm install
fi

# Run seed
echo ""
echo "[Setup] Running seed data..."
cd "$(dirname "$0")" && node src/db/seed.js
echo ""
echo "=============================================="
echo "  NeonDesk Setup Complete!"
echo "=============================================="
echo ""
echo "  To start the server:"
echo "    npm start"
echo "  Or for development with auto-reload:"
echo "    npm run dev"
echo ""
