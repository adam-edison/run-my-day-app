CREATE TABLE "step_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"parent_group_id" uuid,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"loop_count" integer NOT NULL,
	CONSTRAINT "step_group_task_id_position_unique" UNIQUE("task_id","position"),
	CONSTRAINT "step_group_title_is_nonblank" CHECK ("step_group"."title" <> ''),
	CONSTRAINT "step_group_loop_count_is_positive" CHECK ("step_group"."loop_count" > 0)
);
--> statement-breakpoint
ALTER TABLE "step_group" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "step_group" ADD CONSTRAINT "step_group_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_group" ADD CONSTRAINT "step_group_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_group" ADD CONSTRAINT "step_group_parent_group_id_step_group_id_fk" FOREIGN KEY ("parent_group_id") REFERENCES "public"."step_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "step_group_parent_group_id_index" ON "step_group" USING btree ("parent_group_id");--> statement-breakpoint
CREATE INDEX "step_group_user_id_index" ON "step_group" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_group_id_step_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."step_group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "step_group_id_index" ON "step" USING btree ("group_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "step_group" AS PERMISSIVE FOR ALL TO public USING ("step_group"."user_id" = signed_in_user_id()) WITH CHECK ("step_group"."user_id" = signed_in_user_id());--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "step_group" TO %I',
		current_setting('migration.app_role')
	);
END
$$;--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{steps,old}', (
	SELECT jsonb_agg("value" || '{"groupId": null}'::jsonb ORDER BY "ordinality")
	FROM jsonb_array_elements("changes" #> '{steps,old}') WITH ORDINALITY
)) WHERE jsonb_typeof("changes" #> '{steps,old}') = 'array';--> statement-breakpoint
UPDATE "activity_log" SET "changes" = jsonb_set("changes", '{steps,new}', (
	SELECT jsonb_agg("value" || '{"groupId": null}'::jsonb ORDER BY "ordinality")
	FROM jsonb_array_elements("changes" #> '{steps,new}') WITH ORDINALITY
)) WHERE jsonb_typeof("changes" #> '{steps,new}') = 'array';--> statement-breakpoint
UPDATE "activity_log" SET "changes" = "changes" || '{"groups": {"old": [], "new": null}}'::jsonb
WHERE "item_type" = 'task' AND "event_type" = 'deleted';
