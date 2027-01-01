CREATE TABLE `sound` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`sound` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sound_file` (
	`id` text PRIMARY KEY NOT NULL,
	`milliseconds` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sound_file_part` (
	`sound_id` text NOT NULL,
	`position` integer NOT NULL,
	`bytes` blob NOT NULL,
	PRIMARY KEY(`sound_id`, `position`)
);
--> statement-breakpoint
ALTER TABLE `device_load` ADD `has_own_sounds` integer DEFAULT false NOT NULL;