UPDATE `task` SET `task` = json_set(`task`, '$.status', 'ready')
WHERE json_extract(`task`, '$.status') = 'inbox';
--> statement-breakpoint
UPDATE `task` SET `task` = json_set(`task`, '$.statusBeforeDone', 'ready')
WHERE json_extract(`task`, '$.statusBeforeDone') = 'inbox';
--> statement-breakpoint
UPDATE `outbox_entry` SET `change` = json_set(`change`, '$.request.status', 'ready')
WHERE json_extract(`change`, '$.request.status') = 'inbox';
--> statement-breakpoint
UPDATE `outbox_entry` SET `change` = json_set(`change`, '$.request.statusBeforeDone', 'ready')
WHERE json_extract(`change`, '$.request.statusBeforeDone') = 'inbox';
--> statement-breakpoint
CREATE TABLE `filter_without_inbox` (
	`source` text NOT NULL,
	`id` text NOT NULL,
	`filter` text NOT NULL,
	`step` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `filter_without_inbox`
WITH RECURSIVE `changed`(`source`, `id`, `filter`, `step`) AS (
	SELECT 'task_view', `id`, json_extract(`task_view`, '$.filter'), 0
	FROM `task_view` WHERE `task_view` LIKE '%"inbox"%'
	UNION ALL
	SELECT 'outbox_entry', `id`, json_extract(`change`, '$.request.filter'), 0
	FROM `outbox_entry` WHERE `change` LIKE '%"inbox"%'
	UNION ALL
	SELECT `source`, `id`, (
		SELECT CASE
			WHEN `node`.`type` = 'null' THEN json_remove(`changed`.`filter`, `node`.`fullkey`)
			WHEN json_extract(`node`.`value`, '$.operator') = 'is'
				THEN json_set(`changed`.`filter`, `node`.`fullkey` || '.value', 'ready')
			WHEN json_extract(`node`.`value`, '$.operator') = 'isAnyOf'
				THEN json_set(`changed`.`filter`, `node`.`fullkey` || '.value', json((
					SELECT json_group_array(`status`) FROM (
						SELECT CASE WHEN `value` = 'inbox' THEN 'ready' ELSE `value` END AS `status`
						FROM json_each(`node`.`value`, '$.value') GROUP BY 1 ORDER BY min(`key`)
					)
				)))
			WHEN json_extract(`node`.`value`, '$.operator') = 'isNoneOf'
				AND json_array_length(`node`.`value`, '$.value') > 1
				THEN json_set(`changed`.`filter`, `node`.`fullkey` || '.value', json((
					SELECT json_group_array(`value`)
					FROM json_each(`node`.`value`, '$.value') WHERE `value` <> 'inbox'
				)))
			ELSE json_set(`changed`.`filter`, `node`.`fullkey`, json('null'))
		END
		FROM (
			SELECT `type`, `value`, `fullkey`, CASE
				WHEN `type` = 'null' AND `path` LIKE '%.conditions' THEN 3
				WHEN `type` <> 'object' THEN NULL
				WHEN json_extract(`value`, '$.property') = 'status' AND EXISTS (
					SELECT 1 FROM json_each(`tree`.`value`, '$.value') AS `listed`
					WHERE `listed`.`value` = 'inbox'
				) THEN 1
				WHEN `fullkey` <> '$' AND json_array_length(`value`, '$.conditions') > 0 AND NOT EXISTS (
					SELECT 1 FROM json_each(`tree`.`value`, '$.conditions') AS `kept`
					WHERE `kept`.`type` <> 'null'
				) THEN 2
			END AS `rank`
			FROM json_tree(`changed`.`filter`) AS `tree`
			WHERE `rank` IS NOT NULL ORDER BY `rank` LIMIT 1
		) AS `node`
	), `step` + 1
	FROM `changed` WHERE `filter` IS NOT NULL
)
SELECT `source`, `id`, `filter`, max(`step`)
FROM `changed` WHERE `filter` IS NOT NULL GROUP BY `source`, `id`;
--> statement-breakpoint
UPDATE `task_view` SET `task_view` = json_set(`task_view`, '$.filter', json((
	SELECT `filter` FROM `filter_without_inbox`
	WHERE `source` = 'task_view' AND `filter_without_inbox`.`id` = `task_view`.`id`
)))
WHERE `id` IN (SELECT `id` FROM `filter_without_inbox` WHERE `source` = 'task_view');
--> statement-breakpoint
UPDATE `outbox_entry` SET `change` = json_set(`change`, '$.request.filter', json((
	SELECT `filter` FROM `filter_without_inbox`
	WHERE `source` = 'outbox_entry' AND `filter_without_inbox`.`id` = `outbox_entry`.`id`
)))
WHERE `id` IN (SELECT `id` FROM `filter_without_inbox` WHERE `source` = 'outbox_entry');
--> statement-breakpoint
DROP TABLE `filter_without_inbox`;
--> statement-breakpoint
DELETE FROM `task_values_moment`;
