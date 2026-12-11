ALTER TABLE "task" ADD COLUMN "priority" text NOT NULL DEFAULT 'none';--> statement-breakpoint
ALTER TABLE "task" ALTER COLUMN "priority" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_priority_is_known" CHECK ("task"."priority" in ('none', 'low', 'medium', 'high', 'urgent'));
