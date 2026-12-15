ALTER TABLE "task" ADD COLUMN "repeat" jsonb;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_repeat_has_a_due_date" CHECK ("task"."repeat" is null or "task"."due_date" is not null);