import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from './task.schema';

export const step = pgTable(
  'step',
  {
    ...createSharedColumns(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    title: text('title').notNull(),
    estimateSeconds: integer('estimate_seconds').notNull(),
  },
  table => [
    check('step_title_is_nonblank', sql`${table.title} <> ''`),
    check('step_estimate_is_positive', sql`${table.estimateSeconds} > 0`),
    unique('step_task_id_position_unique').on(table.taskId, table.position),
    index('step_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
