ALTER TABLE "task" ADD COLUMN "is_due_optional" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_optional_due_has_a_due_date" CHECK (not "task"."is_due_optional" or "task"."due_date" is not null);--> statement-breakpoint
UPDATE "task"
SET "repeat" = "repeat" || '{"ifMissed": "oweAll"}'::jsonb
WHERE "repeat" ->> 'type' = 'dueDates' AND NOT "repeat" ? 'ifMissed';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{repeat,old}', ("changes" #> '{repeat,old}') || '{"ifMissed": "oweAll"}'::jsonb)
WHERE "changes" #>> '{repeat,old,type}' = 'dueDates' AND NOT ("changes" #> '{repeat,old}') ? 'ifMissed';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{repeat,new}', ("changes" #> '{repeat,new}') || '{"ifMissed": "oweAll"}'::jsonb)
WHERE "changes" #>> '{repeat,new,type}' = 'dueDates' AND NOT ("changes" #> '{repeat,new}') ? 'ifMissed';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{due,old}', ("changes" #> '{due,old}') || '{"isOptional": false}'::jsonb)
WHERE jsonb_typeof("changes" #> '{due,old}') = 'object' AND NOT ("changes" #> '{due,old}') ? 'isOptional';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{due,new}', ("changes" #> '{due,new}') || '{"isOptional": false}'::jsonb)
WHERE jsonb_typeof("changes" #> '{due,new}') = 'object' AND NOT ("changes" #> '{due,new}') ? 'isOptional';
