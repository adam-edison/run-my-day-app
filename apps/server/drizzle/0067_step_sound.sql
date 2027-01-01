CREATE TABLE "own_sound" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "own_sound_name_is_nonblank" CHECK ("own_sound"."name" <> '')
);
--> statement-breakpoint
ALTER TABLE "own_sound" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "step_sound" (
	"step_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"position" integer NOT NULL,
	"type" text NOT NULL,
	"built_in_sound" text,
	"own_sound_id" uuid,
	"track_id" uuid,
	"user_id" uuid NOT NULL,
	CONSTRAINT "step_sound_step_id_id_pk" PRIMARY KEY("step_id","id"),
	CONSTRAINT "step_sound_type_is_known" CHECK ("step_sound"."type" in ('announcement', 'vibration', 'builtInSound', 'ownSound', 'track')),
	CONSTRAINT "step_sound_built_in_sound_fits_its_type" CHECK (("step_sound"."type" = 'builtInSound') = ("step_sound"."built_in_sound" is not null)),
	CONSTRAINT "step_sound_own_sound_fits_its_type" CHECK (("step_sound"."type" = 'ownSound') = ("step_sound"."own_sound_id" is not null)),
	CONSTRAINT "step_sound_track_fits_its_type" CHECK (("step_sound"."type" = 'track') = ("step_sound"."track_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "step_sound" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "own_sound" ADD CONSTRAINT "own_sound_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_sound" ADD CONSTRAINT "step_sound_step_id_step_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."step"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_sound" ADD CONSTRAINT "step_sound_own_sound_id_own_sound_id_fk" FOREIGN KEY ("own_sound_id") REFERENCES "public"."own_sound"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_sound" ADD CONSTRAINT "step_sound_track_id_track_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."track"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_sound" ADD CONSTRAINT "step_sound_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "own_sound_user_id_index" ON "own_sound" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "step_sound_user_id_index" ON "step_sound" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "step_sound_own_sound_id_index" ON "step_sound" USING btree ("own_sound_id");--> statement-breakpoint
CREATE INDEX "step_sound_track_id_index" ON "step_sound" USING btree ("track_id");--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "own_sound" AS PERMISSIVE FOR ALL TO public USING ("own_sound"."user_id" = signed_in_user_id()) WITH CHECK ("own_sound"."user_id" = signed_in_user_id());--> statement-breakpoint
CREATE POLICY "row_of_signed_in_user" ON "step_sound" AS PERMISSIVE FOR ALL TO public USING ("step_sound"."user_id" = signed_in_user_id()) WITH CHECK ("step_sound"."user_id" = signed_in_user_id());--> statement-breakpoint
INSERT INTO "step_sound" ("step_id", "id", "position", "type", "user_id")
SELECT "id", "id", 0, 'announcement', "user_id" FROM "step";
--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "own_sound", "step_sound" TO %I',
		current_setting('migration.app_role')
	);
END
$$;