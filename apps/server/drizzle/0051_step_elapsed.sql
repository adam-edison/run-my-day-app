ALTER TABLE "step" ADD COLUMN "elapsed_seconds" integer;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_elapsed_is_not_negative" CHECK ("step"."elapsed_seconds" >= 0);