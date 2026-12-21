-- Server-measured transcription seconds per meeting (null = unknown, e.g. app closed without Stop).
ALTER TABLE "call_sessions" ADD COLUMN IF NOT EXISTS "stt_seconds" INTEGER;
