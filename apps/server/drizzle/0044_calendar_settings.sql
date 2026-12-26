CREATE TABLE "calendar_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"days_ahead" integer NOT NULL,
	CONSTRAINT "calendar_settings_days_ahead_is_allowed" CHECK ("calendar_settings"."days_ahead" between 2 and 90)
);
--> statement-breakpoint
ALTER TABLE "calendar_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "calendar_settings" ADD CONSTRAINT "calendar_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "calendar_settings_user_id_index" ON "calendar_settings" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "calendar_settings" AS PERMISSIVE FOR ALL TO public USING ("calendar_settings"."user_id" = signed_in_user_id()) WITH CHECK ("calendar_settings"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "calendar_settings" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
