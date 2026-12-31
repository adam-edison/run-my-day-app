CREATE TABLE `default_sound` (
	`id` integer PRIMARY KEY NOT NULL,
	`settings` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `own_sound` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`milliseconds` integer NOT NULL,
	`is_used` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `own_sound_part` (
	`position` integer PRIMARY KEY NOT NULL,
	`bytes` blob NOT NULL
);
