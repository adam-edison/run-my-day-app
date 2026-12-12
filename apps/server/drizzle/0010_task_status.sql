ALTER TABLE "step" ADD COLUMN "status" text NOT NULL DEFAULT 'ready';--> statement-breakpoint
ALTER TABLE "step" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "time_spent_seconds" integer;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "status" text NOT NULL DEFAULT 'ready';--> statement-breakpoint
ALTER TABLE "task" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_status_is_known" CHECK ("step"."status" in ('ready', 'current', 'background', 'interrupted', 'done', 'skipped'));--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_time_spent_is_positive" CHECK ("step"."time_spent_seconds" > 0);--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_status_is_known" CHECK ("task"."status" in ('inbox', 'backlog', 'ready', 'started', 'done', 'canceled'));
