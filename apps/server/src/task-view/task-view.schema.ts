import type { TaskViewFilter, TaskViewLimit, TaskViewSort } from '@run-my-day/core/task-view';
import { sql } from 'drizzle-orm';
import { bigint, check, index, jsonb, pgTable, text } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const taskView = pgTable(
  'task_view',
  {
    ...createSharedColumns(),
    name: text('name').notNull(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    filter: jsonb('filter').$type<TaskViewFilter>().notNull(),
    sorts: jsonb('sorts').$type<TaskViewSort[]>().notNull(),
    manualOrder: jsonb('manual_order').$type<string[]>().default([]).notNull(),
    limit: jsonb('limit').$type<TaskViewLimit>(),
  },
  table => [
    check('task_view_name_is_nonblank', sql`${table.name} <> ''`),
    index('task_view_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
