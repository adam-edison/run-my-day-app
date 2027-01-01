CREATE TABLE "track_play" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"track_id" uuid NOT NULL,
	"played_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "track_play" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "track_play" ADD CONSTRAINT "track_play_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "track_play" ADD CONSTRAINT "track_play_track_id_track_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."track"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "track_play_track_id_index" ON "track_play" USING btree ("track_id");--> statement-breakpoint
CREATE INDEX "track_play_user_id_index" ON "track_play" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "track_play" AS PERMISSIVE FOR ALL TO public USING ("track_play"."user_id" = signed_in_user_id()) WITH CHECK ("track_play"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "track_play" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
