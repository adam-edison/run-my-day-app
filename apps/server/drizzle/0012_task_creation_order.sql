DROP INDEX "task_user_id_created_at_id_index";--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "creation_order" bigint NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "task_creation_order_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1);--> statement-breakpoint
CREATE INDEX "task_user_id_created_at_creation_order_index" ON "task" USING btree ("user_id","created_at","creation_order");
