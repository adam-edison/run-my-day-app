CREATE TABLE `catalog_tracks` (
	`folder_id` text NOT NULL,
	`path` text NOT NULL,
	`title` text,
	`artist` text,
	`album` text,
	`genre` text,
	`year` integer,
	`bpm` integer,
	`key` text,
	`language` text,
	`mood` text,
	`length_in_seconds` real,
	PRIMARY KEY(`folder_id`, `path`),
	FOREIGN KEY (`folder_id`) REFERENCES `music_folders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `music_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`added_order` integer NOT NULL
);
