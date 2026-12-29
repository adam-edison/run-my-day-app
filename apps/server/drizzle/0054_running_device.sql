CREATE TABLE "running_device" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"device_id" uuid NOT NULL,
	"taken_at" bigint NOT NULL,
	"saved_at" bigint NOT NULL,
	"runs" jsonb NOT NULL,
	"background" jsonb NOT NULL,
	CONSTRAINT "running_device_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "running_device" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "running_device" ADD CONSTRAINT "running_device_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "running_device" AS PERMISSIVE FOR ALL TO public USING ("running_device"."user_id" = signed_in_user_id()) WITH CHECK ("running_device"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "running_device" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
