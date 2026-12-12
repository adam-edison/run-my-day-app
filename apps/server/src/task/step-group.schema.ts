import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgTable,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from './task.schema';

export const stepGroup = pgTable(
  'step_group',
  {
    ...createSharedColumns(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    parentGroupId: uuid('parent_group_id').references((): AnyPgColumn => stepGroup.id, {
      onDelete: 'cascade',
    }),
    position: integer('position').notNull(),
    title: text('title').notNull(),
    loopCount: integer('loop_count').notNull(),
  },
  table => [
    check('step_group_title_is_nonblank', sql`${table.title} <> ''`),
    check('step_group_loop_count_is_positive', sql`${table.loopCount} > 0`),
    unique('step_group_task_id_position_unique').on(table.taskId, table.position),
    index('step_group_parent_group_id_index').on(table.parentGroupId),
    index('step_group_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
