ALTER TABLE "step" ADD COLUMN "loop_count" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ALTER COLUMN "loop_count" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_loop_count_is_in_range" CHECK ("step"."loop_count" BETWEEN 1 AND 999);--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = "changes" || '{"loopCount": {"old": null, "new": 1}}'::jsonb
WHERE "item_type" = 'step' AND "event_type" = 'added' AND NOT "changes" ? 'loopCount';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = "changes" || '{"loopCount": {"old": 1, "new": null}}'::jsonb
WHERE "item_type" = 'step' AND "event_type" = 'deleted' AND NOT "changes" ? 'loopCount';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{steps,old}', (
	SELECT jsonb_agg("value" || '{"loopCount": 1}'::jsonb ORDER BY "ordinality")
	FROM jsonb_array_elements("changes" #> '{steps,old}') WITH ORDINALITY
))
WHERE "item_type" = 'task' AND jsonb_typeof("changes" #> '{steps,old}') = 'array';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{steps,new}', (
	SELECT jsonb_agg("value" || '{"loopCount": 1}'::jsonb ORDER BY "ordinality")
	FROM jsonb_array_elements("changes" #> '{steps,new}') WITH ORDINALITY
))
WHERE "item_type" = 'task' AND jsonb_typeof("changes" #> '{steps,new}') = 'array';
