ALTER TABLE "routine" ADD COLUMN "is_archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_status_is_known";--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_status_is_known" CHECK ("task"."status" in ('inbox', 'backlog', 'ready', 'started', 'done', 'canceled', 'archived'));
