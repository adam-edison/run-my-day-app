CREATE TABLE "task" (
	"id" uuid PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "task" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_user_id_created_at_id_index" ON "task" USING btree ("user_id","created_at","id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "task" AS PERMISSIVE FOR ALL TO public USING ("task"."user_id" = signed_in_user_id()) WITH CHECK ("task"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "task" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
