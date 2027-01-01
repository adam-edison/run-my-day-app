UPDATE "task" SET "status" = 'ready' WHERE "status" = 'inbox';--> statement-breakpoint
UPDATE "task" SET "status_before_done" = 'ready' WHERE "status_before_done" = 'inbox';--> statement-breakpoint
UPDATE "applied_change" SET "completion" = jsonb_set("completion", '{before,status}', '"ready"')
WHERE "completion" #>> '{before,status}' = 'inbox';--> statement-breakpoint
UPDATE "applied_change" SET "completion" = jsonb_set("completion", '{before,statusBeforeDone}', '"ready"')
WHERE "completion" #>> '{before,statusBeforeDone}' = 'inbox';--> statement-breakpoint
UPDATE "applied_change" SET "completion" = jsonb_set("completion", '{after,status}', '"ready"')
WHERE "completion" #>> '{after,status}' = 'inbox';--> statement-breakpoint
UPDATE "applied_change" SET "completion" = jsonb_set("completion", '{after,statusBeforeDone}', '"ready"')
WHERE "completion" #>> '{after,statusBeforeDone}' = 'inbox';--> statement-breakpoint
DELETE FROM "activity_log"
WHERE "item_type" = 'task' AND "event_type" = 'statusChanged'
	AND "changes" #>> '{status,old}' IN ('inbox', 'ready')
	AND "changes" #>> '{status,new}' IN ('inbox', 'ready');--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{status,old}', '"ready"')
WHERE "item_type" = 'task' AND "changes" #>> '{status,old}' = 'inbox';--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{status,new}', '"ready"')
WHERE "item_type" = 'task' AND "changes" #>> '{status,new}' = 'inbox';--> statement-breakpoint
CREATE FUNCTION pg_temp.without_inbox(item jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
	kept jsonb;
BEGIN
	IF item ->> 'type' = 'group' THEN
		IF jsonb_array_length(item -> 'conditions') = 0 THEN
			RETURN item;
		END IF;
		SELECT jsonb_agg(changed ORDER BY place) INTO kept
		FROM (
			SELECT pg_temp.without_inbox(entry) AS changed, place
			FROM jsonb_array_elements(item -> 'conditions') WITH ORDINALITY AS entries(entry, place)
		) AS conditions
		WHERE changed IS NOT NULL;
		RETURN jsonb_set(item, '{conditions}', kept);
	END IF;
	IF item ->> 'property' IS DISTINCT FROM 'status' OR NOT item ? 'value' THEN
		RETURN item;
	END IF;
	IF item -> 'value' = '"inbox"' THEN
		RETURN CASE WHEN item ->> 'operator' = 'is' THEN jsonb_set(item, '{value}', '"ready"') END;
	END IF;
	IF jsonb_typeof(item -> 'value') = 'array' AND item -> 'value' ? 'inbox' THEN
		SELECT jsonb_agg(status ORDER BY place) INTO kept
		FROM (
			SELECT CASE WHEN value = 'inbox' THEN 'ready' ELSE value END AS status, min(place) AS place
			FROM jsonb_array_elements_text(item -> 'value') WITH ORDINALITY AS entries(value, place)
			WHERE item ->> 'operator' = 'isAnyOf' OR value <> 'inbox'
			GROUP BY 1
		) AS statuses;
		RETURN jsonb_set(item, '{value}', kept);
	END IF;
	RETURN item;
END;
$$;--> statement-breakpoint
UPDATE "task_view"
SET "filter" = coalesce(pg_temp.without_inbox("filter"), jsonb_set("filter", '{conditions}', '[]'))
WHERE "filter"::text LIKE '%"inbox"%';--> statement-breakpoint
DROP FUNCTION pg_temp.without_inbox(jsonb);--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_status_is_known";--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_status_before_done_is_known";--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_status_is_known" CHECK ("task"."status" in ('ready', 'started', 'done', 'canceled', 'archived'));--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_status_before_done_is_known" CHECK ("task"."status_before_done" in ('ready', 'started', 'done', 'canceled', 'archived'));
