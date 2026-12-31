CREATE TABLE `played_track` (
	`key` text PRIMARY KEY NOT NULL,
	`track` text NOT NULL,
	`play_count` integer NOT NULL,
	`last_played_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `earlier_track_details` (
	`key` text PRIMARY KEY NOT NULL,
	`details` text NOT NULL,
	`earlier_details` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `music_place` ADD `heard_seconds` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `music_place` ADD `is_play_recorded` integer DEFAULT false NOT NULL;