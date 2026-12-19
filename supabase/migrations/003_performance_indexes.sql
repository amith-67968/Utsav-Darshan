-- 003_performance_indexes.sql
-- Additive, non-destructive indexes for the public event queries.
-- Safe to re-run (IF NOT EXISTS throughout). Note: plain CREATE INDEX
-- briefly locks writes on the table; on a large production table, run
-- these with CREATE INDEX CONCURRENTLY outside a transaction instead.

-- Overlap filters (end_date >= overlapFrom) and the calendar feed
-- (status = 'approved' and end_date >= today, ordered by start_date).
create index if not exists events_status_end_date_idx
  on public.events (status, end_date);

-- Category-filtered public listings: status + category, sorted by date.
-- (events_category_idx on category_id alone already exists from 001.)
create index if not exists events_status_category_start_idx
  on public.events (status, category_id, start_date);

-- "Recently added" sort for approved events.
create index if not exists events_status_created_idx
  on public.events (status, created_at desc);

-- Admin reports list joins event_reports -> events; also speeds up
-- cascade deletes of an event's reports.
create index if not exists event_reports_event_idx
  on public.event_reports (event_id);

-- OPTIONAL: trigram indexes make the substring ILIKE search
-- (event_name / city / location / description) index-assisted instead of
-- a sequential scan. They need the pg_trgm extension, whose creation can
-- require elevated privileges and, on Supabase, is usually installed in
-- the `extensions` schema. Left commented out so this migration cannot
-- fail on privileges; enable manually if search gets slow:
--
-- create extension if not exists pg_trgm with schema extensions;
-- create index if not exists events_name_trgm_idx
--   on public.events using gin (event_name extensions.gin_trgm_ops);
-- create index if not exists events_city_trgm_idx
--   on public.events using gin (city extensions.gin_trgm_ops);
-- create index if not exists events_location_trgm_idx
--   on public.events using gin (location extensions.gin_trgm_ops);
