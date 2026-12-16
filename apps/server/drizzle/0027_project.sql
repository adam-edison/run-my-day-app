CREATE TABLE "project_task" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "project_task_project_id_position_unique" UNIQUE("project_id","position"),
	CONSTRAINT "project_task_task_id_unique" UNIQUE("task_id")
);
--> statement-breakpoint
ALTER TABLE "project_task" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"sequence" bigint NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "project_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"order" text NOT NULL,
	"start_date" date,
	CONSTRAINT "project_name_is_nonblank" CHECK ("project"."name" <> ''),
	CONSTRAINT "project_order_is_known" CHECK ("project"."order" in ('inOrder', 'anyOrder'))
);
--> statement-breakpoint
ALTER TABLE "project" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "project_task" ADD CONSTRAINT "project_task_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_task" ADD CONSTRAINT "project_task_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_task" ADD CONSTRAINT "project_task_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_task_user_id_index" ON "project_task" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "project_user_id_created_at_sequence_index" ON "project" USING btree ("user_id","created_at","sequence");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "project_task" AS PERMISSIVE FOR ALL TO public USING ("project_task"."user_id" = signed_in_user_id()) WITH CHECK ("project_task"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "project" AS PERMISSIVE FOR ALL TO public USING ("project"."user_id" = signed_in_user_id()) WITH CHECK ("project"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "project", "project_task" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
