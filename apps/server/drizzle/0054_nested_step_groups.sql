ALTER TABLE "step_group" ADD COLUMN "parent_group_id" uuid;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "finished_outer_rounds" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "step_group" ADD CONSTRAINT "step_group_parent_group_id_step_group_id_fk" FOREIGN KEY ("parent_group_id") REFERENCES "public"."step_group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "step_group_parent_group_id_index" ON "step_group" USING btree ("parent_group_id");--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_finished_outer_rounds_is_in_range" CHECK ("step"."finished_outer_rounds" >= 0);
