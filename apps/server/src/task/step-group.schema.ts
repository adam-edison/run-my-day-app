import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  check,
  index,
  integer,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from './task.schema';

export const stepGroup = pgTable(
  'step_group',
  {
    ...createSharedColumns(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    parentGroupId: uuid('parent_group_id').references((): AnyPgColumn => stepGroup.id),
    name: text('name').notNull(),
    loopCount: integer('loop_count').notNull(),
    position: integer('position').notNull().default(0),
  },
  table => [
    check('step_group_name_is_nonblank', sql`${table.name} <> ''`),
    check('step_group_loop_count_is_in_range', sql`${table.loopCount} BETWEEN 1 AND 999`),
    check('step_group_position_is_in_range', sql`${table.position} >= 0`),
    index('step_group_user_id_index').on(table.userId),
    index('step_group_task_id_index').on(table.taskId),
    index('step_group_parent_group_id_index').on(table.parentGroupId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
