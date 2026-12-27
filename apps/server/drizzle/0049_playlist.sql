CREATE TABLE "playlist_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"playlist_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"track_id" uuid NOT NULL,
	CONSTRAINT "playlist_entry_playlist_id_position_unique" UNIQUE("playlist_id","position")
);
--> statement-breakpoint
ALTER TABLE "playlist_entry" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "playlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "playlist_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	CONSTRAINT "playlist_name_is_nonblank" CHECK ("playlist"."name" <> '')
);
--> statement-breakpoint
ALTER TABLE "playlist" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "track" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text,
	"artist" text,
	"album" text,
	"length_in_seconds" double precision NOT NULL,
	"file_name" text NOT NULL,
	CONSTRAINT "track_length_is_positive" CHECK ("track"."length_in_seconds" > 0)
);
--> statement-breakpoint
ALTER TABLE "track" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "playlist_entry" ADD CONSTRAINT "playlist_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_entry" ADD CONSTRAINT "playlist_entry_playlist_id_playlist_id_fk" FOREIGN KEY ("playlist_id") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_entry" ADD CONSTRAINT "playlist_entry_track_id_track_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."track"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist" ADD CONSTRAINT "playlist_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "track" ADD CONSTRAINT "track_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "playlist_entry_track_id_index" ON "playlist_entry" USING btree ("track_id");--> statement-breakpoint
CREATE INDEX "playlist_entry_user_id_index" ON "playlist_entry" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "playlist_user_id_created_at_sequence_index" ON "playlist" USING btree ("user_id","created_at","sequence");--> statement-breakpoint
CREATE INDEX "track_user_id_index" ON "track" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "playlist_entry" AS PERMISSIVE FOR ALL TO public USING ("playlist_entry"."user_id" = signed_in_user_id()) WITH CHECK ("playlist_entry"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "playlist" AS PERMISSIVE FOR ALL TO public USING ("playlist"."user_id" = signed_in_user_id()) WITH CHECK ("playlist"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "track" AS PERMISSIVE FOR ALL TO public USING ("track"."user_id" = signed_in_user_id()) WITH CHECK ("track"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "playlist", "playlist_entry", "track" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
