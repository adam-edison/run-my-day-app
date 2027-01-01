ALTER TABLE "routine" ADD COLUMN "music_type" text DEFAULT 'alreadyPlaying' NOT NULL;--> statement-breakpoint
ALTER TABLE "routine" ADD COLUMN "music_playlist_id" uuid;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "music_type" text DEFAULT 'alreadyPlaying' NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "music_playlist_id" uuid;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "music_track_id" uuid;--> statement-breakpoint
ALTER TABLE "routine" ADD CONSTRAINT "routine_music_playlist_id_playlist_id_fk" FOREIGN KEY ("music_playlist_id") REFERENCES "public"."playlist"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_music_playlist_id_playlist_id_fk" FOREIGN KEY ("music_playlist_id") REFERENCES "public"."playlist"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_music_track_id_track_id_fk" FOREIGN KEY ("music_track_id") REFERENCES "public"."track"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "routine_music_playlist_id_index" ON "routine" USING btree ("music_playlist_id");--> statement-breakpoint
CREATE INDEX "step_music_playlist_id_index" ON "step" USING btree ("music_playlist_id");--> statement-breakpoint
CREATE INDEX "step_music_track_id_index" ON "step" USING btree ("music_track_id");--> statement-breakpoint
ALTER TABLE "routine" ADD CONSTRAINT "routine_music_type_is_known" CHECK ("routine"."music_type" in ('alreadyPlaying', 'silence', 'playlist'));--> statement-breakpoint
ALTER TABLE "routine" ADD CONSTRAINT "routine_music_playlist_is_set" CHECK (("routine"."music_playlist_id" IS NOT NULL) = ("routine"."music_type" = 'playlist'));--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_music_type_is_known" CHECK ("step"."music_type" in ('alreadyPlaying', 'silence', 'playlist', 'track'));--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_music_playlist_is_set" CHECK (("step"."music_playlist_id" IS NOT NULL) = ("step"."music_type" = 'playlist'));--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_music_track_is_set" CHECK (("step"."music_track_id" IS NOT NULL) = ("step"."music_type" = 'track'));