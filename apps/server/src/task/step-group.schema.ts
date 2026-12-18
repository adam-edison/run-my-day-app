import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from './task.schema';

export const stepGroup = pgTable(
  'step_group',
  {
    ...createSharedColumns(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    loopCount: integer('loop_count').notNull(),
  },
  table => [
    check('step_group_name_is_nonblank', sql`${table.name} <> ''`),
    check('step_group_loop_count_is_in_range', sql`${table.loopCount} BETWEEN 1 AND 999`),
    index('step_group_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
