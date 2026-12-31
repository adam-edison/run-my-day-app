import {
  type Repeat,
  type TaskPriority,
  taskPrioritySchema,
  type TaskStatus,
  taskStatusSchema,
} from '@run-my-day/core/task';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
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
import { category } from '../label/label.schema';

export const task = pgTable(
  'task',
  {
    ...createSharedColumns(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    title: text('title').notNull(),
    status: text('status').$type<TaskStatus>().notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    dueTime: time('due_time', { precision: 0 }),
    dueTimeZone: text('due_time_zone'),
    isDueOptional: boolean('is_due_optional').notNull().default(false),
    repeat: jsonb('repeat').$type<Repeat>(),
    removedRepeat: jsonb('removed_repeat').$type<Repeat>(),
    priority: text('priority').$type<TaskPriority>().notNull(),
    categoryId: uuid('category_id').references(() => category.id, { onDelete: 'set null' }),
    notes: text('notes').notNull().default(''),
    announcesResuming: boolean('announces_resuming').notNull().default(true),
    extraCompletions: boolean('extra_completions').notNull().default(false),
    operationId: uuid('operation_id'),
    lastCompletedAt: timestamp('last_completed_at', { withTimezone: true }),
    completionCount: integer('completion_count').notNull().default(0),
    postponeCount: integer('postpone_count').notNull().default(0),
    statusBeforeDone: text('status_before_done').$type<TaskStatus>(),
  },
  table => [
    check('task_title_is_nonblank', sql`${table.title} <> ''`),
    createKnownValueCheck('task_status_is_known', table.status, taskStatusSchema.options),
    createKnownValueCheck(
      'task_status_before_done_is_known',
      table.statusBeforeDone,
      taskStatusSchema.options
    ),
    createKnownValueCheck('task_priority_is_known', table.priority, taskPrioritySchema.options),
    check(
      'task_due_time_has_a_due_date',
      sql`${table.dueTime} is null or ${table.dueDate} is not null`
    ),
    check(
      'task_due_time_zone_has_a_due_time',
      sql`${table.dueTimeZone} is null or ${table.dueTime} is not null`
    ),
    check(
      'task_optional_due_has_a_due_date',
      sql`not ${table.isDueOptional} or ${table.dueDate} is not null`
    ),
    check(
      'task_repeat_has_a_due_date',
      sql`${table.repeat} is null or ${table.dueDate} is not null`
    ),
    index('task_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    index('task_category_id_index').on(table.categoryId),
    unique('task_user_id_operation_id_unique').on(table.userId, table.operationId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
