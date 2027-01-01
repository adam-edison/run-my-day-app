import type { LastTaskRun } from '@run-my-day/core/skipped-task';
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const deviceLastTaskRun = sqliteTable('last_task_run', {
  taskId: text('task_id').primaryKey(),
  runId: text('run_id').notNull(),
  playedAt: text('played_at').notNull(),
  skip: text('skip', { mode: 'json' }).$type<LastTaskRun['skip']>(),
});
