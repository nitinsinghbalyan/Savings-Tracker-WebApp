-- ============================================================
-- Health sync details — session 98 (Health section, phase 1)
--
-- Adds to health_sync_state what the Garmin sync screen shows:
--   datasets          per-dataset status and last success
--                     ({"hrv": {"status": "rate_limited", "last_ok_at": "…"}, …})
--   log               the last 10 syncs (time, outcome, short message)
--   history_offset    how far back the activity history import has read
--   history_complete  true once Garmin returned a short page
--   key_expires_on    the Personal API key's expiry, typed in by you
--                     (Garmin does not expose it)
--
-- Needs add_health_tables.sql first. The RLS policies from that file already
-- cover these columns (they are per row). Before this runs, the sync keeps
-- working without history import or the log.
--
-- Safe to run more than once. Run the WHOLE file in the Supabase SQL editor.
-- ============================================================

ALTER TABLE health_sync_state ADD COLUMN IF NOT EXISTS datasets         jsonb   NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE health_sync_state ADD COLUMN IF NOT EXISTS log              jsonb   NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE health_sync_state ADD COLUMN IF NOT EXISTS history_offset   integer NOT NULL DEFAULT 0;
ALTER TABLE health_sync_state ADD COLUMN IF NOT EXISTS history_complete boolean NOT NULL DEFAULT false;
ALTER TABLE health_sync_state ADD COLUMN IF NOT EXISTS key_expires_on   date;

-- Ask PostgREST to pick up the new columns now instead of on its next reload.
NOTIFY pgrst, 'reload schema';
