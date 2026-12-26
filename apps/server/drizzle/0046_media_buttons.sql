CREATE TABLE "media_button" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"button" text NOT NULL,
	"action" jsonb NOT NULL,
	CONSTRAINT "media_button_button_is_known" CHECK ("media_button"."button" in ('playPause', 'nextTrack', 'previousTrack', 'fastForward', 'rewind'))
);
--> statement-breakpoint
ALTER TABLE "media_button" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "media_button" ADD CONSTRAINT "media_button_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "media_button_user_id_button_index" ON "media_button" USING btree ("user_id","button");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "media_button" AS PERMISSIVE FOR ALL TO public USING ("media_button"."user_id" = signed_in_user_id()) WITH CHECK ("media_button"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "media_button" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
