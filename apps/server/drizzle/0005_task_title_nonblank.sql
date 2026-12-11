ALTER TABLE "task" DROP CONSTRAINT "task_title_is_trimmed_and_nonblank";--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_title_is_nonblank" CHECK ("task"."title" <> '');