CREATE TABLE "calendar_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"google_event_id" text NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"start_date" date,
	"end_date" date,
	CONSTRAINT "calendar_event_google_event_id_is_nonblank" CHECK ("calendar_event"."google_event_id" <> ''),
	CONSTRAINT "calendar_event_kind_is_known" CHECK ("calendar_event"."kind" in ('timed', 'allDay')),
	CONSTRAINT "calendar_event_times_match_kind" CHECK (case
        when "calendar_event"."kind" = 'timed' then "calendar_event"."starts_at" is not null and "calendar_event"."ends_at" is not null and "calendar_event"."start_date" is null and "calendar_event"."end_date" is null
        when "calendar_event"."kind" = 'allDay' then "calendar_event"."start_date" is not null and "calendar_event"."end_date" is not null and "calendar_event"."starts_at" is null and "calendar_event"."ends_at" is null
        else false
      end)
);
--> statement-breakpoint
ALTER TABLE "calendar_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "google_calendar_connection" ADD COLUMN "last_read_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "calendar_event_user_id_google_event_id_index" ON "calendar_event" USING btree ("user_id","google_event_id");--> statement-breakpoint
CREATE INDEX "calendar_event_user_id_index" ON "calendar_event" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "calendar_event" AS PERMISSIVE FOR ALL TO public USING ("calendar_event"."user_id" = signed_in_user_id()) WITH CHECK ("calendar_event"."user_id" = signed_in_user_id());
--> statement-breakpoint
CREATE FUNCTION list_calendar_read_user_ids()
RETURNS TABLE (user_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
	SELECT connection.user_id
	FROM public.google_calendar_connection AS connection
	WHERE connection.blocks_calendar_id IS NOT NULL
		AND EXISTS (
			SELECT 1
			FROM public."session" AS session
			WHERE session.user_id = connection.user_id
				AND session.expires_at > now()
		);
$$;
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "calendar_event" TO %I',
		current_setting('migration.app_role')
	);
	EXECUTE format(
		'REVOKE ALL ON FUNCTION list_calendar_read_user_ids() FROM PUBLIC; GRANT EXECUTE ON FUNCTION list_calendar_read_user_ids() TO %I',
		current_setting('migration.app_role')
	);
END
$$;
