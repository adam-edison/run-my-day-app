CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"item_type" text NOT NULL,
	"item_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"changes" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_log_user_id_occurred_at_id_index" ON "activity_log" USING btree ("user_id","occurred_at","id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "activity_log" AS PERMISSIVE FOR ALL TO public USING ("activity_log"."user_id" = signed_in_user_id()) WITH CHECK ("activity_log"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "activity_log" TO %I',
		current_setting('migration.app_role')
	);
END
$$;