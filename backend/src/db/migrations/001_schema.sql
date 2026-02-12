-- ============================================================
-- NeonDesk Database Schema - Migration 001
-- ============================================================
-- Run: psql -d neondesk -f 001_schema.sql
-- Or via npm: npm run migrate
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- Drop existing tables (for clean re-runs during development)
-- ============================================================
DROP TABLE IF EXISTS promo_usage CASCADE;
DROP TABLE IF EXISTS booking_addons CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS guest_sessions CASCADE;
DROP TABLE IF EXISTS promo_codes CASCADE;
DROP TABLE IF EXISTS addon_types CASCADE;
DROP TABLE IF EXISTS space_amenities CASCADE;
DROP TABLE IF EXISTS amenities CASCADE;
DROP TABLE IF EXISTS spaces CASCADE;
DROP TABLE IF EXISTS space_types CASCADE;
DROP TABLE IF EXISTS floors CASCADE;

-- Drop triggers and functions
DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
DROP TRIGGER IF EXISTS update_spaces_updated_at ON spaces;
DROP FUNCTION IF EXISTS update_updated_at_column();

-- ============================================================
-- PERSISTENT TABLES (never auto-deleted by cleanup)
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

-- Space-Amenities Junction Table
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

-- Primary index for availability/conflict checks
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

-- Booking Add-ons Junction Table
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
-- TRIGGERS: Auto-update updated_at timestamps
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_spaces_updated_at
    BEFORE UPDATE ON spaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
