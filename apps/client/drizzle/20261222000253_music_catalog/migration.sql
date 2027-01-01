CREATE TABLE `catalog_tracks` (
	`folder_id` text NOT NULL,
	`path` text NOT NULL,
	`added_at` text NOT NULL,
	`title` text,
	`artist` text,
	`album` text,
	`genre` text,
	`year` integer,
	`bpm` integer,
	`key` text,
	`language` text,
	`mood` text,
	`length_in_seconds` real NOT NULL,
	PRIMARY KEY(`folder_id`, `path`),
	FOREIGN KEY (`folder_id`) REFERENCES `music_folders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `music_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`added_order` integer NOT NULL,
	`problem` text
);
--> statement-breakpoint
CREATE TABLE `unadded_files` (
	`folder_id` text NOT NULL,
	`path` text NOT NULL,
	`reason` text NOT NULL,
	PRIMARY KEY(`folder_id`, `path`),
	FOREIGN KEY (`folder_id`) REFERENCES `music_folders`(`id`) ON UPDATE no action ON DELETE no action
);
