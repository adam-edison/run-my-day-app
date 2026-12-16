UPDATE "task"
SET "repeat" = jsonb_set("repeat", '{ends,completedCount}', '0'::jsonb)
WHERE "repeat" #>> '{ends,type}' = 'afterCount' AND NOT ("repeat" -> 'ends') ? 'completedCount';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{repeat,old,ends,completedCount}', '0'::jsonb)
WHERE "changes" #>> '{repeat,old,ends,type}' = 'afterCount'
	AND NOT ("changes" #> '{repeat,old,ends}') ? 'completedCount';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set("changes", '{repeat,new,ends,completedCount}', '0'::jsonb)
WHERE "changes" #>> '{repeat,new,ends,type}' = 'afterCount'
	AND NOT ("changes" #> '{repeat,new,ends}') ? 'completedCount';
