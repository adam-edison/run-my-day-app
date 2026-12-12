UPDATE "task"
SET "repeat" = '{"type": "rule", "ifMissed": "stayOverdue", "ends": {"type": "never"}}'::jsonb || "repeat"
WHERE "repeat" IS NOT NULL AND NOT "repeat" ? 'type';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set(
	"changes",
	'{repeat,old}',
	'{"type": "rule", "ifMissed": "stayOverdue", "ends": {"type": "never"}}'::jsonb || ("changes" #> '{repeat,old}')
)
WHERE jsonb_typeof("changes" #> '{repeat,old}') = 'object' AND NOT ("changes" #> '{repeat,old}') ? 'type';
--> statement-breakpoint
UPDATE "activity_log"
SET "changes" = jsonb_set(
	"changes",
	'{repeat,new}',
	'{"type": "rule", "ifMissed": "stayOverdue", "ends": {"type": "never"}}'::jsonb || ("changes" #> '{repeat,new}')
)
WHERE jsonb_typeof("changes" #> '{repeat,new}') = 'object' AND NOT ("changes" #> '{repeat,new}') ? 'type';
