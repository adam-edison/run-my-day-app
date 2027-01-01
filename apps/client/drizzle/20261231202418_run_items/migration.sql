CREATE TABLE `routine_run_item` (
	`run_id` text NOT NULL,
	`list` text NOT NULL,
	`position` integer NOT NULL,
	`item` text NOT NULL,
	PRIMARY KEY(`run_id`, `list`, `position`)
);
--> statement-breakpoint
INSERT INTO `routine_run_item` (`run_id`, `list`, `position`, `item`)
SELECT `routine_run`.`id`, `lists`.`key`, `items`.`key`,
	CASE WHEN `items`.`type` IN ('object', 'array') THEN `items`.`value` ELSE json_quote(`items`.`value`) END
FROM `routine_run`, json_each(`routine_run`.`run`) AS `lists`, json_each(`lists`.`value`) AS `items`
WHERE `lists`.`type` = 'array';
--> statement-breakpoint
UPDATE `routine_run` SET `run` = json_replace(`run`,
	'$.steps', json('[]'),
	'$.stepRuns', json('[]'),
	'$.pauseChanges', json('[]'),
	'$.extensions', json('[]'),
	'$.skippedIndexes', json('[]'),
	'$.awayTaskIds', json('[]'),
	'$.stoppedTaskIds', json('[]'),
	'$.innerRuns', json('[]'),
	'$.innerRunRecords', json('[]'),
	'$.saves', json('[]')
);
