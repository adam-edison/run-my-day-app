ALTER TABLE "step" ADD COLUMN "wait_for_done" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ALTER COLUMN "wait_for_done" DROP DEFAULT;--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = "changes" || '{"waitForDone": {"old": null, "new": false}}'::jsonb
WHERE "item_type" = 'step' AND "event_type" = 'added' AND NOT "changes" ? 'waitForDone';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = "changes" || '{"waitForDone": {"old": false, "new": null}}'::jsonb
WHERE "item_type" = 'step' AND "event_type" = 'deleted' AND NOT "changes" ? 'waitForDone';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{steps}', (
	SELECT jsonb_object_agg("side", CASE WHEN jsonb_typeof("list") = 'array' THEN (
		SELECT jsonb_agg("step" || '{"waitForDone": false}'::jsonb ORDER BY "position")
		FROM jsonb_array_elements("list") WITH ORDINALITY AS "steps"("step", "position")
	) ELSE "list" END)
	FROM jsonb_each("changes" -> 'steps') AS "sides"("side", "list")
))
WHERE "item_type" = 'task' AND jsonb_typeof("changes" -> 'steps') = 'object';
