CREATE TABLE `app_version` (
	`id` integer PRIMARY KEY NOT NULL,
	`version` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `day_and_time_version` (
	`position` integer PRIMARY KEY NOT NULL,
	`version` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `device_load` (
	`id` integer PRIMARY KEY NOT NULL,
	`loaded_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `routine` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`routine` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `task` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`task` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `outbox_entry` (
	`sequence` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`id` text NOT NULL,
	`change` text NOT NULL,
	`refusal` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_entry_id_unique` ON `outbox_entry` (`id`);