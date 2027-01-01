CREATE TABLE `last_task_run` (
	`task_id` text PRIMARY KEY,
	`played_at` text NOT NULL,
	`skip` text
);
