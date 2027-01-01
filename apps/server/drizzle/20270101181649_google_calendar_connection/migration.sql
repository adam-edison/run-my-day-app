CREATE TABLE "google_calendar_connection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"encrypted_refresh_token" text NOT NULL,
	CONSTRAINT "google_calendar_connection_encrypted_refresh_token_is_nonblank" CHECK ("google_calendar_connection"."encrypted_refresh_token" <> '')
);
--> statement-breakpoint
ALTER TABLE "google_calendar_connection" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "google_calendar_connection" ADD CONSTRAINT "google_calendar_connection_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "google_calendar_connection_user_id_index" ON "google_calendar_connection" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "google_calendar_connection" AS PERMISSIVE FOR ALL TO public USING ("google_calendar_connection"."user_id" = signed_in_user_id()) WITH CHECK ("google_calendar_connection"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "google_calendar_connection" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
