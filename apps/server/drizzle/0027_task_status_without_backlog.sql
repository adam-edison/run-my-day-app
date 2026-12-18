UPDATE "task" SET "status" = 'inbox' WHERE "status" = 'backlog';--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{status,old}', '"inbox"')
WHERE "item_type" = 'task' AND "changes" #>> '{status,old}' = 'backlog';--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{status,new}', '"inbox"')
WHERE "item_type" = 'task' AND "changes" #>> '{status,new}' = 'backlog';--> statement-breakpoint
CREATE FUNCTION pg_temp.inbox_for_backlog(item jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
BEGIN
	IF item ->> 'type' = 'group' THEN
		RETURN jsonb_set(item, '{conditions}', (
			SELECT coalesce(jsonb_agg(pg_temp.inbox_for_backlog(entry) ORDER BY place), '[]'::jsonb)
			FROM jsonb_array_elements(item -> 'conditions') WITH ORDINALITY AS entries(entry, place)
		));
	END IF;
	IF item ->> 'property' IS DISTINCT FROM 'status' OR NOT item ? 'value' THEN
		RETURN item;
	END IF;
	IF jsonb_typeof(item -> 'value') = 'string' AND item ->> 'value' = 'backlog' THEN
		RETURN jsonb_set(item, '{value}', '"inbox"');
	END IF;
	IF jsonb_typeof(item -> 'value') = 'array' THEN
		RETURN jsonb_set(item, '{value}', (
			SELECT jsonb_agg(status ORDER BY place)
			FROM (
				SELECT CASE WHEN value = 'backlog' THEN 'inbox' ELSE value END AS status, min(place) AS place
				FROM jsonb_array_elements_text(item -> 'value') WITH ORDINALITY AS entries(value, place)
				GROUP BY 1
			) AS statuses
		));
	END IF;
	RETURN item;
END;
$$;--> statement-breakpoint
UPDATE "task_view" SET "filter" = pg_temp.inbox_for_backlog("filter")
WHERE "filter"::text LIKE '%"backlog"%';--> statement-breakpoint
DROP FUNCTION pg_temp.inbox_for_backlog(jsonb);--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_status_is_known";--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_status_is_known" CHECK ("task"."status" in ('inbox', 'ready', 'started', 'done', 'canceled'));
