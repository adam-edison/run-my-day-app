CREATE INDEX "step_group_task_id_index" ON "step_group" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "step_group_id_index" ON "step" USING btree ("group_id");