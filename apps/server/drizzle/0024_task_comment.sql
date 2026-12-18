CREATE TABLE "task_comment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "task_comment_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"text" text NOT NULL,
	"operation_id" uuid NOT NULL,
	CONSTRAINT "task_comment_user_id_operation_id_unique" UNIQUE("user_id","operation_id"),
	CONSTRAINT "task_comment_text_is_nonblank" CHECK ("task_comment"."text" <> '')
);
--> statement-breakpoint
ALTER TABLE "task_comment" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_log" ADD COLUMN "task_id" uuid;--> statement-breakpoint
ALTER TABLE "task_comment" ADD CONSTRAINT "task_comment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_comment" ADD CONSTRAINT "task_comment_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_comment_task_id_created_at_sequence_index" ON "task_comment" USING btree ("task_id","created_at","sequence");--> statement-breakpoint
CREATE INDEX "task_comment_user_id_index" ON "task_comment" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "task_comment" AS PERMISSIVE FOR ALL TO public USING ("task_comment"."user_id" = signed_in_user_id()) WITH CHECK ("task_comment"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "task_comment" TO %I',
		current_setting('migration.app_role')
	);
END
$$;