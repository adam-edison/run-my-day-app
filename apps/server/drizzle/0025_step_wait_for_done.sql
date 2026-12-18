ALTER TABLE "step" ADD COLUMN "wait_for_done" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ALTER COLUMN "wait_for_done" DROP DEFAULT;--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = "changes" || '{"waitForDone": {"old": null, "new": false}}'::jsonb
WHERE "item_type" = 'step' AND "event_type" = 'added' AND NOT "changes" ? 'waitForDone';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = "changes" || '{"waitForDone": {"old": false, "new": null}}'::jsonb
WHERE "item_type" = 'step' AND "event_type" = 'deleted' AND NOT "changes" ? 'waitForDone';
