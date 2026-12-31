ALTER TABLE "routine" ADD COLUMN "announces_start" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "routine" ADD COLUMN "announces_end" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "announces_start" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "announces_resuming" boolean DEFAULT true NOT NULL;