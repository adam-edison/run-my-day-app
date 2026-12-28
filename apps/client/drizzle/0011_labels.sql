CREATE TABLE `label` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`label` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `device_load` ADD `has_labels` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `task_values` ADD `category` blob;--> statement-breakpoint
ALTER TABLE `task_values` ADD `tags` blob;--> statement-breakpoint
DELETE FROM `task_values_moment`;