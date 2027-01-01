CREATE TABLE "task_view" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "task_view_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"filter" jsonb NOT NULL,
	"sorts" jsonb NOT NULL,
	CONSTRAINT "task_view_name_is_nonblank" CHECK ("task_view"."name" <> '')
);
--> statement-breakpoint
ALTER TABLE "task_view" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "task_view" ADD CONSTRAINT "task_view_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_view_user_id_created_at_sequence_index" ON "task_view" USING btree ("user_id","created_at","sequence");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "task_view" AS PERMISSIVE FOR ALL TO public USING ("task_view"."user_id" = signed_in_user_id()) WITH CHECK ("task_view"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "task_view" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
