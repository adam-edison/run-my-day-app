CREATE TABLE `block` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`block` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `event_memory` (
	`id` integer PRIMARY KEY NOT NULL,
	`memory` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `device_load` ADD `has_blocks` integer DEFAULT false NOT NULL;