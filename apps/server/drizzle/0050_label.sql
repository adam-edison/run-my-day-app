CREATE TABLE "category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "category_name_is_nonblank" CHECK ("category"."name" <> ''),
	CONSTRAINT "category_color_is_known" CHECK ("category"."color" in ('berryRed', 'red', 'orange', 'yellow', 'oliveGreen', 'limeGreen', 'green', 'mintGreen', 'teal', 'skyBlue', 'lightBlue', 'blue', 'grape', 'violet', 'lavender', 'magenta', 'salmon', 'charcoal', 'grey', 'taupe'))
);
--> statement-breakpoint
ALTER TABLE "category" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "joined_label" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"new_id" uuid NOT NULL,
	CONSTRAINT "joined_label_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
ALTER TABLE "joined_label" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"parent_id" uuid,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "tag_name_is_nonblank" CHECK ("tag"."name" <> ''),
	CONSTRAINT "tag_is_not_inside_itself" CHECK ("tag"."parent_id" <> "tag"."id"),
	CONSTRAINT "tag_color_is_known" CHECK ("tag"."color" in ('berryRed', 'red', 'orange', 'yellow', 'oliveGreen', 'limeGreen', 'green', 'mintGreen', 'teal', 'skyBlue', 'lightBlue', 'blue', 'grape', 'violet', 'lavender', 'magenta', 'salmon', 'charcoal', 'grey', 'taupe'))
);
--> statement-breakpoint
ALTER TABLE "tag" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "task_tag" (
	"task_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "task_tag_task_id_tag_id_pk" PRIMARY KEY("task_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "task_tag" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "joined_label" ADD CONSTRAINT "joined_label_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag" ADD CONSTRAINT "tag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag" ADD CONSTRAINT "tag_parent_id_tag_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tag"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_tag" ADD CONSTRAINT "task_tag_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_tag" ADD CONSTRAINT "task_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_tag" ADD CONSTRAINT "task_tag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "category_user_id_position_index" ON "category" USING btree ("user_id","position");--> statement-breakpoint
CREATE INDEX "tag_user_id_position_index" ON "tag" USING btree ("user_id","position");--> statement-breakpoint
CREATE INDEX "tag_parent_id_index" ON "tag" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "task_tag_user_id_index" ON "task_tag" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "task_tag_tag_id_index" ON "task_tag" USING btree ("tag_id");--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_category_id_index" ON "task" USING btree ("category_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "category" AS PERMISSIVE FOR ALL TO public USING ("category"."user_id" = signed_in_user_id()) WITH CHECK ("category"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "joined_label" AS PERMISSIVE FOR ALL TO public USING ("joined_label"."user_id" = signed_in_user_id()) WITH CHECK ("joined_label"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "tag" AS PERMISSIVE FOR ALL TO public USING ("tag"."user_id" = signed_in_user_id()) WITH CHECK ("tag"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "task_tag" AS PERMISSIVE FOR ALL TO public USING ("task_tag"."user_id" = signed_in_user_id()) WITH CHECK ("task_tag"."user_id" = signed_in_user_id());
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "category", "tag", "joined_label", "task_tag" TO %I',
		current_setting('migration.app_role')
	);
END
$$;