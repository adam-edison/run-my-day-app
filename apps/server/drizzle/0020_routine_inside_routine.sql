ALTER TABLE "routine_entry" ALTER COLUMN "task_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD COLUMN "inner_routine_id" uuid;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_inner_routine_id_routine_id_fk" FOREIGN KEY ("inner_routine_id") REFERENCES "public"."routine"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "routine_entry_inner_routine_id_index" ON "routine_entry" USING btree ("inner_routine_id");--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_is_task_or_routine" CHECK (num_nonnulls("routine_entry"."task_id", "routine_entry"."inner_routine_id") = 1);
