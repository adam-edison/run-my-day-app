CREATE TABLE "day_and_time_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "day_and_time_settings_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"day_starts_at" time(0) NOT NULL,
	"time_zone_mode" text NOT NULL,
	"time_zone" text NOT NULL,
	"first_day_of_week" text NOT NULL,
	CONSTRAINT "day_and_time_settings_time_zone_is_nonblank" CHECK ("day_and_time_settings"."time_zone" <> ''),
	CONSTRAINT "day_and_time_settings_time_zone_mode_is_known" CHECK ("day_and_time_settings"."time_zone_mode" in ('automatic', 'fixed')),
	CONSTRAINT "day_and_time_settings_first_day_of_week_is_a_day" CHECK ("day_and_time_settings"."first_day_of_week" in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'))
);
--> statement-breakpoint
ALTER TABLE "day_and_time_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "day_and_time_settings" ADD CONSTRAINT "day_and_time_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "day_and_time_settings_user_id_effective_from_sequence_index" ON "day_and_time_settings" USING btree ("user_id","effective_from","sequence");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "day_and_time_settings" AS PERMISSIVE FOR ALL TO public USING ("day_and_time_settings"."user_id" = signed_in_user_id()) WITH CHECK ("day_and_time_settings"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "day_and_time_settings" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
