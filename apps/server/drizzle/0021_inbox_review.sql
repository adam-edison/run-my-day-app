ALTER TABLE "task" ADD COLUMN "snoozed_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "duplicate_of_task_id" uuid;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_duplicate_of_task_id_task_id_fk" FOREIGN KEY ("duplicate_of_task_id") REFERENCES "public"."task"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_snooze_is_for_an_inbox_task" CHECK ("task"."snoozed_until" is null or "task"."status" = 'inbox');--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_duplicate_is_canceled" CHECK ("task"."duplicate_of_task_id" is null or "task"."status" = 'canceled');--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_is_not_a_duplicate_of_itself" CHECK ("task"."duplicate_of_task_id" is null or "task"."duplicate_of_task_id" <> "task"."id");--> statement-breakpoint
CREATE INDEX "task_duplicate_of_task_id_index" ON "task" USING btree ("duplicate_of_task_id");