CREATE TABLE `tracks_before_scan` (
	`folder_id` text NOT NULL,
	`path` text NOT NULL,
	`track` text NOT NULL,
	PRIMARY KEY(`folder_id`, `path`),
	FOREIGN KEY (`folder_id`) REFERENCES `music_folders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `music_folders` ADD `open_scan` text;