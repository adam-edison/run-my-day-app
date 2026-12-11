import {
  type TaskPriority,
  taskPrioritySchema,
  type TaskStatus,
  taskStatusSchema,
} from '@run-my-day/core/task';
import { sql } from 'drizzle-orm';
import { check, index, pgTable, text } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const task = pgTable(
  'task',
  {
    ...createSharedColumns(),
    title: text('title').notNull(),
    status: text('status').$type<TaskStatus>().notNull(),
    priority: text('priority').$type<TaskPriority>().notNull(),
  },
  table => [
    check('task_title_is_nonblank', sql`${table.title} <> ''`),
    createKnownValueCheck('task_status_is_known', table.status, taskStatusSchema.options),
    createKnownValueCheck('task_priority_is_known', table.priority, taskPrioritySchema.options),
    index('task_user_id_created_at_id_index').on(table.userId, table.createdAt, table.id),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
