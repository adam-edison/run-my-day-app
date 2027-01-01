CREATE TABLE `last_task_run` (
	`task_id` text PRIMARY KEY,
	`run_id` text NOT NULL,
	`played_at` text NOT NULL,
	`skip` text
);
