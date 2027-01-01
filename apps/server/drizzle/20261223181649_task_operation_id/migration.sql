ALTER TABLE "task" ADD COLUMN "operation_id" uuid;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_user_id_operation_id_unique" UNIQUE("user_id","operation_id");