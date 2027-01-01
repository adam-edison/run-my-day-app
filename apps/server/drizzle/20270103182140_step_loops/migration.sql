ALTER TABLE "step" ADD COLUMN "finished_rounds" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ADD COLUMN "finished_loops" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "step_group" ADD COLUMN "sequence" bigint NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "step_group_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1);--> statement-breakpoint
ALTER TABLE "step_group" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_finished_rounds_is_in_range" CHECK ("step"."finished_rounds" >= 0);--> statement-breakpoint
ALTER TABLE "step" ADD CONSTRAINT "step_finished_loops_is_in_range" CHECK ("step"."finished_loops" >= 0);--> statement-breakpoint
ALTER TABLE "step_group" ADD CONSTRAINT "step_group_position_is_in_range" CHECK ("step_group"."position" >= 0);