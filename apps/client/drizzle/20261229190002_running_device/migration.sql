CREATE TABLE `running_device` (
	`id` integer PRIMARY KEY NOT NULL,
	`device_id` text NOT NULL,
	`taken_at` integer NOT NULL,
	`saved_at` integer NOT NULL,
	`elsewhere` text
);
--> statement-breakpoint
INSERT INTO `running_device` (`id`, `device_id`, `taken_at`, `saved_at`)
SELECT
	1,
	lower(
		hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) ||
		'-8' || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))
	),
	coalesce(max(CAST(strftime('%s', json_extract(`run`, '$.runStartedAt')) AS integer)), 0) * 1000,
	0
FROM `routine_run`;
