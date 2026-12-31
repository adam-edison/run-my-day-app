DROP TABLE `track_files`;--> statement-breakpoint
CREATE TABLE `track_files` (
	`entry_id` text PRIMARY KEY NOT NULL,
	`details` text NOT NULL,
	`previous_details` text,
	`known_details` text NOT NULL
);
