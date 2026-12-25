CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "device_key" uuid NOT NULL UNIQUE,
  "email" text UNIQUE,
  "name" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "title" text DEFAULT 'New session' NOT NULL,
  "topic" text DEFAULT 'General' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "messages" (
  "id" text PRIMARY KEY NOT NULL,
  "session_id" uuid NOT NULL REFERENCES "sessions"("id") ON DELETE cascade,
  "role" text NOT NULL,
  "content" text NOT NULL,
  "generative_payload" jsonb,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "review_results" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "topic" text NOT NULL,
  "correct_answers" integer NOT NULL,
  "total_questions" integer NOT NULL,
  "metadata" jsonb,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "sessions_user_updated_idx" ON "sessions" ("user_id", "updated_at");
CREATE INDEX IF NOT EXISTS "messages_session_created_idx" ON "messages" ("session_id", "created_at");
CREATE INDEX IF NOT EXISTS "review_results_user_created_idx" ON "review_results" ("user_id", "created_at");
