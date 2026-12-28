CREATE TABLE `music_place` (
	`id` integer PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`track_index` integer NOT NULL,
	`seconds` real NOT NULL,
	`held_by_run` text
);
--> statement-breakpoint
CREATE TABLE `queued_music` (
	`position` integer PRIMARY KEY NOT NULL,
	`queued` text NOT NULL
);
