import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from '../task/task.schema';
import { taskView } from '../task-view/task-view.schema';
import { routine } from './routine.schema';

export const routineEntry = pgTable(
  'routine_entry',
  {
    ...createSharedColumns(),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routine.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    taskId: uuid('task_id').references(() => task.id, { onDelete: 'cascade' }),
    innerRoutineId: uuid('inner_routine_id').references(() => routine.id, {
      onDelete: 'cascade',
    }),
    taskViewId: uuid('task_view_id').references(() => taskView.id, { onDelete: 'cascade' }),
  },
  table => [
    unique('routine_entry_routine_id_position_unique').on(table.routineId, table.position),
    index('routine_entry_task_id_index').on(table.taskId),
    index('routine_entry_inner_routine_id_index').on(table.innerRoutineId),
    index('routine_entry_task_view_id_index').on(table.taskViewId),
    index('routine_entry_user_id_index').on(table.userId),
    check(
      'routine_entry_is_task_routine_or_view',
      sql`num_nonnulls(${table.taskId}, ${table.innerRoutineId}, ${table.taskViewId}) = 1`
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
