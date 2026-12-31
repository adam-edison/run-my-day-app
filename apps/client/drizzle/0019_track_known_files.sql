CREATE TABLE `__new_track_files` (
	`entry_id` text PRIMARY KEY NOT NULL,
	`details` text NOT NULL,
	`previous_details` text,
	`known_details` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_track_files` (`entry_id`, `details`, `previous_details`, `known_details`)
SELECT `entry_id`, `details`, `previous_details`, json_array(json(`details`))
FROM `track_files`, `playlist`, json_each(`playlist`.`playlist`, '$.entries') AS `entry`
WHERE json_extract(`entry`.`value`, '$.id') = `entry_id`
	AND (
		(
			json_extract(`entry`.`value`, '$.track.title') = json_extract(`details`, '$.title')
			AND json_extract(`entry`.`value`, '$.track.artist') = json_extract(`details`, '$.artist')
		)
		OR (
			json_extract(`entry`.`value`, '$.track.fileName') = json_extract(`details`, '$.fileName')
			AND abs(
				json_extract(`entry`.`value`, '$.track.lengthInSeconds')
				- json_extract(`details`, '$.lengthInSeconds')
			) <= 2
		)
	);
--> statement-breakpoint
DROP TABLE `track_files`;
--> statement-breakpoint
ALTER TABLE `__new_track_files` RENAME TO `track_files`;
