ALTER TABLE "routine_entry" DROP CONSTRAINT "routine_entry_is_task_or_routine";--> statement-breakpoint
ALTER TABLE "routine_entry" ADD COLUMN "task_view_id" uuid;--> statement-breakpoint
ALTER TABLE "task_view" ADD COLUMN "limit" jsonb;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_task_view_id_task_view_id_fk" FOREIGN KEY ("task_view_id") REFERENCES "public"."task_view"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "routine_entry_task_view_id_index" ON "routine_entry" USING btree ("task_view_id");--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_is_task_routine_or_view" CHECK (num_nonnulls("routine_entry"."task_id", "routine_entry"."inner_routine_id", "routine_entry"."task_view_id") = 1);