ALTER TABLE "routine_entry" ADD COLUMN "loop_count" integer NOT NULL DEFAULT 1;--> statement-breakpoint
ALTER TABLE "routine_entry" ALTER COLUMN "loop_count" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "routine_entry" ADD CONSTRAINT "routine_entry_loop_count_is_positive" CHECK ("routine_entry"."loop_count" > 0);