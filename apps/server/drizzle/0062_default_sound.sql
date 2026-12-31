CREATE TABLE "default_sound" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"sound" text DEFAULT 'correct' NOT NULL,
	"volume" integer DEFAULT 100 NOT NULL,
	CONSTRAINT "default_sound_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "default_sound_sound_is_nonblank" CHECK ("default_sound"."sound" <> ''),
	CONSTRAINT "default_sound_volume_is_in_range" CHECK ("default_sound"."volume" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "default_sound" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "default_sound" ADD CONSTRAINT "default_sound_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "default_sound" AS PERMISSIVE FOR ALL TO public USING ("default_sound"."user_id" = signed_in_user_id()) WITH CHECK ("default_sound"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "default_sound" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
