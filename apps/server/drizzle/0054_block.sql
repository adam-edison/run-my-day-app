CREATE TABLE "block_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"block_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" text NOT NULL,
	"routine_id" uuid,
	"task_view_id" uuid,
	"limit_unit" text,
	"limit_count" integer,
	CONSTRAINT "block_entry_block_id_position_unique" UNIQUE("block_id","position"),
	CONSTRAINT "block_entry_kind_is_known" CHECK ("block_entry"."kind" in ('routine', 'view')),
	CONSTRAINT "block_entry_limit_unit_is_known" CHECK ("block_entry"."limit_unit" in ('tasks', 'steps', 'minutes')),
	CONSTRAINT "block_entry_routine_has_only_a_routine" CHECK (("block_entry"."kind" = 'routine') = ("block_entry"."routine_id" is not null) and ("block_entry"."kind" = 'view' or num_nonnulls("block_entry"."task_view_id", "block_entry"."limit_unit") = 0)),
	CONSTRAINT "block_entry_limit_is_complete" CHECK (num_nonnulls("block_entry"."limit_unit", "block_entry"."limit_count") in (0, 2) and coalesce("block_entry"."limit_count", 1) >= 1)
);
--> statement-breakpoint
ALTER TABLE "block_entry" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "block" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "block_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"buffer_minutes" integer DEFAULT 0 NOT NULL,
	"is_repeating" boolean DEFAULT false NOT NULL,
	CONSTRAINT "block_name_is_nonblank" CHECK ("block"."name" <> ''),
	CONSTRAINT "block_buffer_minutes_is_in_range" CHECK ("block"."buffer_minutes" between 0 and 240)
);
--> statement-breakpoint
ALTER TABLE "block" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "elapsed_seconds" integer;--> statement-breakpoint
ALTER TABLE "block_entry" ADD CONSTRAINT "block_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block_entry" ADD CONSTRAINT "block_entry_block_id_block_id_fk" FOREIGN KEY ("block_id") REFERENCES "public"."block"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block_entry" ADD CONSTRAINT "block_entry_routine_id_routine_id_fk" FOREIGN KEY ("routine_id") REFERENCES "public"."routine"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block_entry" ADD CONSTRAINT "block_entry_task_view_id_task_view_id_fk" FOREIGN KEY ("task_view_id") REFERENCES "public"."task_view"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block" ADD CONSTRAINT "block_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "block_entry_routine_id_index" ON "block_entry" USING btree ("routine_id");--> statement-breakpoint
CREATE INDEX "block_entry_task_view_id_index" ON "block_entry" USING btree ("task_view_id");--> statement-breakpoint
CREATE INDEX "block_entry_user_id_index" ON "block_entry" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "block_user_id_name_index" ON "block" USING btree ("user_id",lower("name")) WHERE not "block"."is_archived";--> statement-breakpoint
CREATE INDEX "block_user_id_created_at_sequence_index" ON "block" USING btree ("user_id","created_at","sequence");--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_elapsed_is_not_negative" CHECK ("step"."elapsed_seconds" >= 0);--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "block_entry" AS PERMISSIVE FOR ALL TO public USING ("block_entry"."user_id" = signed_in_user_id()) WITH CHECK ("block_entry"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "block" AS PERMISSIVE FOR ALL TO public USING ("block"."user_id" = signed_in_user_id()) WITH CHECK ("block"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "block", "block_entry" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
