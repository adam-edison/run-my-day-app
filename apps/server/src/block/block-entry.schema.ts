import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { routine } from '../routine/routine.schema';
import { taskView } from '../task-view/task-view.schema';
import { block } from './block.schema';

export const blockEntry = pgTable(
  'block_entry',
  {
    ...createSharedColumns(),
    blockId: uuid('block_id')
      .notNull()
      .references(() => block.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    routineId: uuid('routine_id').references(() => routine.id, { onDelete: 'cascade' }),
    taskViewId: uuid('task_view_id').references(() => taskView.id, { onDelete: 'cascade' }),
  },
  table => [
    unique('block_entry_block_id_position_unique').on(table.blockId, table.position),
    index('block_entry_routine_id_index').on(table.routineId),
    index('block_entry_task_view_id_index').on(table.taskViewId),
    index('block_entry_user_id_index').on(table.userId),
    check(
      'block_entry_is_routine_or_view',
      sql`num_nonnulls(${table.routineId}, ${table.taskViewId}) = 1`
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
