-- Meeting lifecycle: a call is charged when capture is confirmed live (reserved -> active),
-- never at reservation. Safe on existing data: no rows are deleted or re-counted.

ALTER TABLE "call_sessions" ADD COLUMN IF NOT EXISTS "activated_at" TIMESTAMP(3);

-- Meetings that were already charged under the old model keep their charge.
UPDATE "call_sessions"
SET "activated_at" = "started_at"
WHERE "activated_at" IS NULL AND "status" IN ('active', 'completed');

CREATE INDEX IF NOT EXISTS "call_sessions_status_started_at_idx" ON "call_sessions" ("status", "started_at");
