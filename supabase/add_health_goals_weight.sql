-- ============================================================
-- Health phase 2: fitness goals and weight — session 99
--
-- health_goals   — targets for distance, time, workouts, steps, sleep or
--                  weight over a week, month, year or until a date.
--                  Progress is worked out in the app from Garmin data and
--                  logged weight; nothing is stored per goal but the target.
-- health_weights — weight logged by hand, one reading per day (logging
--                  again that day replaces it).
--
-- Workouts added by hand need no change: they go into health_workouts with
-- source = 'manual'.
--
-- Same RLS as add_health_tables.sql. Safe to run more than once. Run the
-- WHOLE file in the Supabase SQL editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS health_goals (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metric      text NOT NULL CHECK (metric IN ('distance', 'time', 'count', 'steps', 'sleep', 'weight')),
  sport       text CHECK (sport IS NULL OR sport IN ('run', 'ride', 'walk', 'any')),
  target      numeric NOT NULL CHECK (target > 0),
  period      text NOT NULL CHECK (period IN ('week', 'month', 'year', 'date')),
  start_date  date NOT NULL DEFAULT CURRENT_DATE,
  end_date    date,
  start_value numeric,
  priority    text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  archived_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (period <> 'date' OR end_date IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS health_weights (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date       date NOT NULL,
  kg         numeric(5, 2) NOT NULL CHECK (kg BETWEEN 20 AND 400),
  note       text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_health_goals_user ON health_goals (user_id, archived_at);
CREATE INDEX IF NOT EXISTS idx_health_weights_user_date ON health_weights (user_id, date DESC);

ALTER TABLE health_goals   ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_goals   FORCE ROW LEVEL SECURITY;
ALTER TABLE health_weights FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['health_goals', 'health_weights'] LOOP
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
REVOKE ALL ON health_goals, health_weights FROM anon;

NOTIFY pgrst, 'reload schema';
