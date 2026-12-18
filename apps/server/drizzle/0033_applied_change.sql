CREATE TABLE "applied_change" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"change_id" uuid NOT NULL,
	CONSTRAINT "applied_change_user_id_change_id_unique" UNIQUE("user_id","change_id")
);
--> statement-breakpoint
ALTER TABLE "applied_change" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "applied_change" ADD CONSTRAINT "applied_change_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "applied_change" AS PERMISSIVE FOR ALL TO public USING ("applied_change"."user_id" = signed_in_user_id()) WITH CHECK ("applied_change"."user_id" = signed_in_user_id());--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "applied_change" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
