CREATE TABLE "routine_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"routine_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"task_id" uuid NOT NULL,
	CONSTRAINT "routine_entry_routine_id_position_unique" UNIQUE("routine_id","position")
);
--> statement-breakpoint
ALTER TABLE "routine_entry" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "routine" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"sequence" bigint NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "routine_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	CONSTRAINT "routine_name_is_nonblank" CHECK ("routine"."name" <> '')
);
--> statement-breakpoint
ALTER TABLE "routine" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_routine_id_routine_id_fk" FOREIGN KEY ("routine_id") REFERENCES "public"."routine"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine" ADD CONSTRAINT "routine_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "routine_entry_task_id_index" ON "routine_entry" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "routine_entry_user_id_index" ON "routine_entry" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "routine_user_id_created_at_sequence_index" ON "routine" USING btree ("user_id","created_at","sequence");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "routine_entry" AS PERMISSIVE FOR ALL TO public USING ("routine_entry"."user_id" = signed_in_user_id()) WITH CHECK ("routine_entry"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "routine" AS PERMISSIVE FOR ALL TO public USING ("routine"."user_id" = signed_in_user_id()) WITH CHECK ("routine"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "routine", "routine_entry" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
