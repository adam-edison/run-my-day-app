CREATE TABLE `task_values` (
	`id` text PRIMARY KEY NOT NULL,
	`search_text` text NOT NULL,
	`stale_after` text,
	`title` blob,
	`title_order` blob,
	`status` blob,
	`status_order` blob,
	`priority` blob,
	`priority_order` blob,
	`due` blob,
	`due_order` blob,
	`repeat` blob,
	`repeat_order` blob,
	`estimate` blob,
	`estimate_order` blob,
	`steps` blob,
	`steps_order` blob,
	`created_at` blob,
	`created_at_order` blob
);
--> statement-breakpoint
CREATE INDEX `task_values_title_order` ON `task_values` (`title_order`);--> statement-breakpoint
CREATE TABLE `task_values_moment` (
	`id` integer PRIMARY KEY NOT NULL,
	`settings` text NOT NULL,
	`today` text NOT NULL
);
