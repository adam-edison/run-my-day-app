CREATE TABLE "task_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"content_type" text NOT NULL,
	CONSTRAINT "task_image_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "task_image_content_type_is_known" CHECK ("task_image"."content_type" in ('image/jpeg', 'image/png'))
);
--> statement-breakpoint
ALTER TABLE "task_image" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "task_image" ADD CONSTRAINT "task_image_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_image" ADD CONSTRAINT "task_image_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_image_task_id_index" ON "task_image" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "task_image_user_id_index" ON "task_image" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "task_image" AS PERMISSIVE FOR ALL TO public USING ("task_image"."user_id" = signed_in_user_id()) WITH CHECK ("task_image"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "task_image" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
