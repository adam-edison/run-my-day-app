ALTER TABLE "step" DROP CONSTRAINT "step_status_is_known";--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "status_before_done" text;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_status_is_known" CHECK ("step"."status" in ('ready', 'current', 'background', 'interrupted', 'done'));--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_status_before_done_is_known" CHECK ("task"."status_before_done" in ('inbox', 'ready', 'started', 'done', 'canceled', 'archived'));