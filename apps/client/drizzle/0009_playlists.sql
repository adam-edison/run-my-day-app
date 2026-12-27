CREATE TABLE `playlist` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`playlist` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `device_load` ADD `has_playlists` integer DEFAULT false NOT NULL;