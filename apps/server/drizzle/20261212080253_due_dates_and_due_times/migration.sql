ALTER TABLE "task" ADD COLUMN "due_date" date;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "due_time" time(0);--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_due_time_has_a_due_date" CHECK ("task"."due_time" is null or "task"."due_date" is not null);