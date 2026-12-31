DELETE FROM `routine_run`;
--> statement-breakpoint
DELETE FROM `background_tasks`;
--> statement-breakpoint
UPDATE `running_device` SET `elsewhere` = NULL;
--> statement-breakpoint
DELETE FROM `outbox_entry`
WHERE json_extract(`change`, '$.type') IN ('recordRunStart', 'recordRunEnd');
