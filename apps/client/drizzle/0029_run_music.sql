PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_queued_music` (
	`layer_key` text NOT NULL,
	`position` integer NOT NULL,
	`queued` text NOT NULL,
	PRIMARY KEY(`layer_key`, `position`)
);
--> statement-breakpoint
INSERT INTO `__new_queued_music`("layer_key", "position", "queued") SELECT '', "position", "queued" FROM `queued_music`;--> statement-breakpoint
DROP TABLE `queued_music`;--> statement-breakpoint
ALTER TABLE `__new_queued_music` RENAME TO `queued_music`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_music_place` (
	`layer_key` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`track_index` integer NOT NULL,
	`seconds` real NOT NULL,
	`heard_seconds` real DEFAULT 0 NOT NULL,
	`is_play_recorded` integer DEFAULT false NOT NULL,
	`held_by_run` text,
	`is_wanted` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_music_place`("layer_key", "source", "track_index", "seconds", "heard_seconds", "is_play_recorded", "held_by_run", "is_wanted") SELECT '', "source", "track_index", "seconds", "heard_seconds", "is_play_recorded", "held_by_run", "held_by_run" IS NOT NULL FROM `music_place`;--> statement-breakpoint
DROP TABLE `music_place`;--> statement-breakpoint
ALTER TABLE `__new_music_place` RENAME TO `music_place`;