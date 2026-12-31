CREATE TABLE `file_changes` (
	`folder_id` text NOT NULL,
	`path` text NOT NULL,
	`track_before` text,
	`is_scan_finished` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`folder_id`, `path`),
	FOREIGN KEY (`folder_id`) REFERENCES `music_folders`(`id`) ON UPDATE no action ON DELETE no action
);
