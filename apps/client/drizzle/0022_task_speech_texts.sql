ALTER TABLE `task_values` ADD `speech_texts` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
CREATE INDEX `task_position` ON `task` (`position`);--> statement-breakpoint
DELETE FROM `task_values_moment`;
