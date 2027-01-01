CREATE TABLE "blocks_calendar" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"calendar_id" text NOT NULL,
	"name" text NOT NULL,
	"last_read_at" timestamp with time zone,
	CONSTRAINT "blocks_calendar_user_id_calendar_id_unique" UNIQUE("user_id","calendar_id"),
	CONSTRAINT "blocks_calendar_calendar_id_is_nonblank" CHECK ("blocks_calendar"."calendar_id" <> '')
);
--> statement-breakpoint
ALTER TABLE "blocks_calendar" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "blocks_calendar" ADD CONSTRAINT "blocks_calendar_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "blocks_calendar" AS PERMISSIVE FOR ALL TO public USING ("blocks_calendar"."user_id" = signed_in_user_id()) WITH CHECK ("blocks_calendar"."user_id" = signed_in_user_id());
--> statement-breakpoint
INSERT INTO "blocks_calendar" ("user_id", "calendar_id", "name", "last_read_at")
SELECT "user_id", "blocks_calendar_id", "blocks_calendar_name", "last_read_at"
FROM "google_calendar_connection"
WHERE "blocks_calendar_id" IS NOT NULL;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD COLUMN "calendar_id" text;
--> statement-breakpoint
UPDATE "calendar_event" SET "calendar_id" = "blocks_calendar"."calendar_id"
FROM "blocks_calendar"
WHERE "blocks_calendar"."user_id" = "calendar_event"."user_id";
--> statement-breakpoint
DELETE FROM "calendar_event" WHERE "calendar_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "calendar_event" ALTER COLUMN "calendar_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_blocks_calendar_fk" FOREIGN KEY ("user_id","calendar_id") REFERENCES "public"."blocks_calendar"("user_id","calendar_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
DROP INDEX "calendar_event_user_id_google_event_id_index";
--> statement-breakpoint
CREATE UNIQUE INDEX "calendar_event_user_id_calendar_id_google_event_id_index" ON "calendar_event" USING btree ("user_id","calendar_id","google_event_id");
--> statement-breakpoint
CREATE OR REPLACE FUNCTION list_calendar_read_user_ids()
RETURNS TABLE (user_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
	SELECT connection.user_id
	FROM public.google_calendar_connection AS connection
	WHERE EXISTS (
			SELECT 1
			FROM public.blocks_calendar AS calendar
			WHERE calendar.user_id = connection.user_id
		)
		AND EXISTS (
			SELECT 1
			FROM public."session" AS session
			WHERE session.user_id = connection.user_id
				AND session.expires_at > now()
		);
$$;
--> statement-breakpoint
ALTER TABLE "google_calendar_connection" DROP CONSTRAINT "google_calendar_connection_blocks_calendar_is_whole";
--> statement-breakpoint
ALTER TABLE "google_calendar_connection" DROP CONSTRAINT "google_calendar_connection_blocks_calendar_id_is_nonblank";
--> statement-breakpoint
ALTER TABLE "google_calendar_connection" DROP COLUMN "blocks_calendar_id";
--> statement-breakpoint
ALTER TABLE "google_calendar_connection" DROP COLUMN "blocks_calendar_name";
--> statement-breakpoint
ALTER TABLE "google_calendar_connection" DROP COLUMN "last_read_at";
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "blocks_calendar" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
