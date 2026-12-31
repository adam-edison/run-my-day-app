CREATE TABLE `announcement_volume` (
	`id` integer PRIMARY KEY NOT NULL,
	`voice` integer DEFAULT 100 NOT NULL,
	`default_sound` integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
INSERT INTO `announcement_volume` (`id`, `default_sound`)
SELECT 1, COALESCE(json_extract(`settings`, '$.volume'), 100) FROM `default_sound` LIMIT 1;
--> statement-breakpoint
DELETE FROM `outbox_entry`
WHERE json_extract(`change`, '$.type') = 'saveDefaultSound'
	AND json_extract(`change`, '$.request.volume') IS NOT NULL;
