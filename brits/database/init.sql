-- BRITS PostgreSQL Initialization Script
-- Sets up performance settings, extensions, and indices

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For LIKE search optimization

-- Set default transaction isolation for ACID compliance
ALTER DATABASE brits_db SET default_transaction_isolation TO 'read committed';

-- ─────────────────────────────────────────────────────────────────────────────
-- Performance tuning (adjust based on available RAM)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER SYSTEM SET max_connections = 200;
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '768MB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;
ALTER SYSTEM SET random_page_cost = 1.1;

-- Advisory lock namespace for BRITS seat booking (prevents double-booking)
-- Lock IDs are derived from: schedule_id XOR seat_id
COMMENT ON DATABASE brits_db IS 'BRITS - Bangladesh Railway Integrated Ticketing System Database';
