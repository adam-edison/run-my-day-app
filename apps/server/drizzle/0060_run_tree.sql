DELETE FROM "activity_log";--> statement-breakpoint
DELETE FROM "running_device";--> statement-breakpoint
ALTER TABLE "activity_log" ADD COLUMN "run_id" uuid;