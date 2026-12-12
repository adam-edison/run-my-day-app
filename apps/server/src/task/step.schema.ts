import { type StepStatus, stepStatusSchema } from '@run-my-day/core/task';
import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import { stepGroup } from './step-group.schema';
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
    loopCount: integer('loop_count').notNull(),
    status: text('status').$type<StepStatus>().notNull(),
    timeSpentSeconds: integer('time_spent_seconds'),
    groupId: uuid('group_id').references(() => stepGroup.id),
  },
  table => [
    check('step_title_is_nonblank', sql`${table.title} <> ''`),
    check('step_estimate_is_positive', sql`${table.estimateSeconds} > 0`),
    check('step_loop_count_is_positive', sql`${table.loopCount} > 0`),
    createKnownValueCheck('step_status_is_known', table.status, stepStatusSchema.options),
    check('step_time_spent_is_positive', sql`${table.timeSpentSeconds} > 0`),
    unique('step_task_id_position_unique').on(table.taskId, table.position),
    index('step_group_id_index').on(table.groupId),
    index('step_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
