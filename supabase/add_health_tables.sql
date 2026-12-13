-- ============================================================
-- Health data (Garmin Connect, beta) — session 97
--
-- Three tables for data pulled from Garmin's Personal API by
-- api/garmin/sync.js. The sync runs as the signed-in user (their JWT),
-- so these per-user RLS policies are what let it write — there is no
-- service-role key anywhere.
--
-- `raw` keeps Garmin's original JSON so the column mapping can improve
-- later without re-fetching.
--
-- Safe to run more than once. Run the WHOLE file in the Supabase SQL editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS health_daily (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source            text NOT NULL DEFAULT 'garmin',
  date              date NOT NULL,
  steps             integer,
  active_kcal       integer,
  resting_hr        integer,
  sleep_minutes     integer,
  sleep_score       integer,
  hrv_avg           integer,
  body_battery_high integer,
  body_battery_low  integer,
  stress_avg        integer,
  raw               jsonb,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, source, date)
);

CREATE TABLE IF NOT EXISTS health_workouts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source      text NOT NULL DEFAULT 'garmin',
  external_id text NOT NULL,
  started_at  timestamptz,
  type        text,
  name        text,
  duration_s  integer,
  distance_m  numeric,
  kcal        integer,
  avg_hr      integer,
  raw         jsonb,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, source, external_id)
);

CREATE TABLE IF NOT EXISTS health_sync_state (
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source           text NOT NULL,
  last_synced_date date,
  last_synced_at   timestamptz,
  last_error       text,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, source)
);

CREATE INDEX IF NOT EXISTS idx_health_daily_user_date ON health_daily (user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_health_workouts_user_started ON health_workouts (user_id, started_at DESC);

-- Row-level security: on and forced, per-user policies (same pattern as
-- fix_net_worth_rls.sql — new public tables are granted to anon by default,
-- so RLS is the only thing keeping them private).
ALTER TABLE health_daily      ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_workouts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_sync_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_daily      FORCE ROW LEVEL SECURITY;
ALTER TABLE health_workouts   FORCE ROW LEVEL SECURITY;
ALTER TABLE health_sync_state FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['health_daily', 'health_workouts', 'health_sync_state'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "users_select_own_%1$s" ON %1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "users_insert_own_%1$s" ON %1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "users_update_own_%1$s" ON %1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "users_delete_own_%1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "users_select_own_%1$s" ON %1$I FOR SELECT TO authenticated USING (user_id = auth.uid())', t);
    EXECUTE format('CREATE POLICY "users_insert_own_%1$s" ON %1$I FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid())', t);
    EXECUTE format('CREATE POLICY "users_update_own_%1$s" ON %1$I FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t);
    EXECUTE format('CREATE POLICY "users_delete_own_%1$s" ON %1$I FOR DELETE TO authenticated USING (user_id = auth.uid())', t);
  END LOOP;
END $$;

-- Anonymous visitors get nothing, even if a policy is ever loosened.
REVOKE ALL ON health_daily, health_workouts, health_sync_state FROM anon;
