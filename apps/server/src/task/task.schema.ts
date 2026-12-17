import {
  type Repeat,
  type TaskPriority,
  taskPrioritySchema,
  type TaskStatus,
  taskStatusSchema,
} from '@run-my-day/core/task';
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  check,
  date,
  index,
  jsonb,
  pgTable,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const task = pgTable(
  'task',
  {
    ...createSharedColumns(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    title: text('title').notNull(),
    status: text('status').$type<TaskStatus>().notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    dueTime: time('due_time', { precision: 0 }),
    repeat: jsonb('repeat').$type<Repeat>(),
    priority: text('priority').$type<TaskPriority>().notNull(),
    notes: text('notes').notNull().default(''),
    operationId: uuid('operation_id'),
    snoozedUntil: timestamp('snoozed_until', { withTimezone: true }),
    duplicateOfTaskId: uuid('duplicate_of_task_id').references((): AnyPgColumn => task.id, {
      onDelete: 'set null',
    }),
    lastCompletedAt: timestamp('last_completed_at', { withTimezone: true }),
  },
  table => [
    check('task_title_is_nonblank', sql`${table.title} <> ''`),
    createKnownValueCheck('task_status_is_known', table.status, taskStatusSchema.options),
    createKnownValueCheck('task_priority_is_known', table.priority, taskPrioritySchema.options),
    check(
      'task_due_time_has_a_due_date',
      sql`${table.dueTime} is null or ${table.dueDate} is not null`
    ),
    check(
      'task_repeat_has_a_due_date',
      sql`${table.repeat} is null or ${table.dueDate} is not null`
    ),
    check(
      'task_snooze_is_for_an_inbox_task',
      sql`${table.snoozedUntil} is null or ${table.status} = 'inbox'`
    ),
    check(
      'task_duplicate_is_canceled',
      sql`${table.duplicateOfTaskId} is null or ${table.status} = 'canceled'`
    ),
    check(
      'task_is_not_a_duplicate_of_itself',
      sql`${table.duplicateOfTaskId} is null or ${table.duplicateOfTaskId} <> ${table.id}`
    ),
    index('task_duplicate_of_task_id_index').on(table.duplicateOfTaskId),
    index('task_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    unique('task_user_id_operation_id_unique').on(table.userId, table.operationId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();

export const taskColumns = {
  id: task.id,
  title: task.title,
  status: task.status,
  priority: task.priority,
  notes: task.notes,
  createdAt: task.createdAt,
  dueDate: task.dueDate,
  dueTime: task.dueTime,
  repeat: task.repeat,
  snoozedUntil: task.snoozedUntil,
  duplicateOfTaskId: task.duplicateOfTaskId,
  lastCompletedAt: task.lastCompletedAt,
};
