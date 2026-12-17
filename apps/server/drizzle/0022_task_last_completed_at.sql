ALTER TABLE "task" ADD COLUMN "last_completed_at" timestamp with time zone;--> statement-breakpoint
UPDATE "task"
SET "last_completed_at" = (
	SELECT max("activity_log"."occurred_at")
	FROM "activity_log"
	WHERE "activity_log"."item_type" = 'task'
		AND "activity_log"."item_id" = "task"."id"
		AND "activity_log"."event_type" = 'statusChanged'
		AND "activity_log"."changes" #>> '{status,new}' = 'done'
);
