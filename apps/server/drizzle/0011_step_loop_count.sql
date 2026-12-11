ALTER TABLE "step" ADD COLUMN "loop_count" integer NOT NULL DEFAULT 1;--> statement-breakpoint
ALTER TABLE "step" ALTER COLUMN "loop_count" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_loop_count_is_positive" CHECK ("step"."loop_count" > 0);--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{steps,old}', (
	SELECT jsonb_agg("value" || '{"loopCount": 1}'::jsonb ORDER BY "ordinality")
	FROM jsonb_array_elements("changes" #> '{steps,old}') WITH ORDINALITY
)) WHERE jsonb_typeof("changes" #> '{steps,old}') = 'array';--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{steps,new}', (
	SELECT jsonb_agg("value" || '{"loopCount": 1}'::jsonb ORDER BY "ordinality")
	FROM jsonb_array_elements("changes" #> '{steps,new}') WITH ORDINALITY
)) WHERE jsonb_typeof("changes" #> '{steps,new}') = 'array';
