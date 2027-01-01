CREATE TABLE "announcement_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"announces_free_time" boolean DEFAULT true NOT NULL,
	CONSTRAINT "announcement_settings_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "announcement_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "block" ADD COLUMN "announces_start" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "block" ADD COLUMN "announces_overbooked" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "block" ADD COLUMN "announces_warning" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "block" ADD COLUMN "announces_end" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "block" ADD COLUMN "warning_seconds" integer DEFAULT 300 NOT NULL;--> statement-breakpoint
ALTER TABLE "announcement_settings" ADD CONSTRAINT "announcement_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block" ADD CONSTRAINT "block_warning_seconds_is_positive" CHECK ("block"."warning_seconds" > 0);--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "announcement_settings" AS PERMISSIVE FOR ALL TO public USING ("announcement_settings"."user_id" = signed_in_user_id()) WITH CHECK ("announcement_settings"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "announcement_settings" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
