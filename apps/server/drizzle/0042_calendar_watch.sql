CREATE TABLE "calendar_watch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"calendar_id" text NOT NULL,
	"channel_id" text NOT NULL,
	"resource_id" text NOT NULL,
	"address" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "calendar_watch_calendar_id_is_nonblank" CHECK ("calendar_watch"."calendar_id" <> ''),
	CONSTRAINT "calendar_watch_channel_id_is_nonblank" CHECK ("calendar_watch"."channel_id" <> ''),
	CONSTRAINT "calendar_watch_resource_id_is_nonblank" CHECK ("calendar_watch"."resource_id" <> ''),
	CONSTRAINT "calendar_watch_address_is_nonblank" CHECK ("calendar_watch"."address" <> '')
);
--> statement-breakpoint
ALTER TABLE "calendar_watch" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "calendar_watch" ADD CONSTRAINT "calendar_watch_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "calendar_watch_user_id_calendar_id_index" ON "calendar_watch" USING btree ("user_id","calendar_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "calendar_watch" AS PERMISSIVE FOR ALL TO public USING ("calendar_watch"."user_id" = signed_in_user_id()) WITH CHECK ("calendar_watch"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "calendar_watch" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
