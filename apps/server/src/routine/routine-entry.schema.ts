import { index, integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from '../task/task.schema';
import { routine } from './routine.schema';

export const routineEntry = pgTable(
  'routine_entry',
  {
    ...createSharedColumns(),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routine.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
  },
  table => [
    unique('routine_entry_routine_id_position_unique').on(table.routineId, table.position),
    index('routine_entry_task_id_index').on(table.taskId),
    index('routine_entry_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
