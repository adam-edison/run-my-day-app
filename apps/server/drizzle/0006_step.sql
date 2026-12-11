CREATE TABLE "step" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"estimate_seconds" integer NOT NULL,
	CONSTRAINT "step_task_id_position_unique" UNIQUE("task_id","position"),
	CONSTRAINT "step_title_is_nonblank" CHECK ("step"."title" <> ''),
	CONSTRAINT "step_estimate_is_positive" CHECK ("step"."estimate_seconds" > 0)
);
--> statement-breakpoint
ALTER TABLE "step" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "step_user_id_index" ON "step" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "step" AS PERMISSIVE FOR ALL TO public USING ("step"."user_id" = signed_in_user_id()) WITH CHECK ("step"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "step" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
--> statement-breakpoint
INSERT INTO "step" ("user_id", "task_id", "position", "title", "estimate_seconds")
SELECT "user_id", "id", 0, "title", 300 FROM "task";