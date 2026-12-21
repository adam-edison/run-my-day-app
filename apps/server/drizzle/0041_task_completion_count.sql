ALTER TABLE "task" ADD COLUMN "completion_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "task"
SET "completion_count" = (
	SELECT count(*)
	FROM "activity_log"
	WHERE "activity_log"."item_type" = 'task'
		AND "activity_log"."item_id" = "task"."id"
		AND "activity_log"."event_type" = 'statusChanged'
		AND "activity_log"."changes" #>> '{status,new}' = 'done'
);
