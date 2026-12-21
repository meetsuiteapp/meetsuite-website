-- Baseline migration: add stable desktop session id for idempotent usage sync.
-- Apply on existing databases without reset. Backfill legacy rows before NOT NULL.

ALTER TABLE "call_sessions" ADD COLUMN IF NOT EXISTS "desktop_session_id" TEXT;

UPDATE "call_sessions"
SET "desktop_session_id" = 'legacy:' || "id"
WHERE "desktop_session_id" IS NULL;

ALTER TABLE "call_sessions" ALTER COLUMN "desktop_session_id" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "call_sessions_user_id_desktop_session_id_key"
ON "call_sessions" ("user_id", "desktop_session_id");