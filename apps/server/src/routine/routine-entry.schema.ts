import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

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
    loopCount: integer('loop_count').notNull(),
    taskId: uuid('task_id').references(() => task.id, { onDelete: 'cascade' }),
    innerRoutineId: uuid('inner_routine_id').references(() => routine.id, {
      onDelete: 'cascade',
    }),
  },
  table => [
    unique('routine_entry_routine_id_position_unique').on(table.routineId, table.position),
    check('routine_entry_loop_count_is_positive', sql`${table.loopCount} > 0`),
    check(
      'routine_entry_is_task_or_routine',
      sql`num_nonnulls(${table.taskId}, ${table.innerRoutineId}) = 1`
    ),
    index('routine_entry_task_id_index').on(table.taskId),
    index('routine_entry_inner_routine_id_index').on(table.innerRoutineId),
    index('routine_entry_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
