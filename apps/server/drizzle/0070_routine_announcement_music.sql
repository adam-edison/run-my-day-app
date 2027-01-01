ALTER TABLE "routine" ADD COLUMN "announcement_music" text DEFAULT 'lower' NOT NULL;--> statement-breakpoint
ALTER TABLE "routine" ADD COLUMN "lowered_music_percent" integer DEFAULT 40 NOT NULL;--> statement-breakpoint
ALTER TABLE "routine" ADD COLUMN "rewinds_music" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "routine" ADD CONSTRAINT "routine_announcement_music_is_known" CHECK ("routine"."announcement_music" in ('lower', 'pause'));--> statement-breakpoint
ALTER TABLE "routine" ADD CONSTRAINT "routine_lowered_music_percent_is_in_range" CHECK ("routine"."lowered_music_percent" BETWEEN 0 AND 100);