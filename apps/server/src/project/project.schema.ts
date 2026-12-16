import { type ProjectOrder, projectOrderSchema } from '@run-my-day/core/project';
import { sql } from 'drizzle-orm';
import { bigint, check, date, index, pgTable, text } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const project = pgTable(
  'project',
  {
    ...createSharedColumns(),
    name: text('name').notNull(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    order: text('order').$type<ProjectOrder>().notNull(),
    startDate: date('start_date', { mode: 'string' }),
  },
  table => [
    check('project_name_is_nonblank', sql`${table.name} <> ''`),
    createKnownValueCheck('project_order_is_known', table.order, projectOrderSchema.options),
    index('project_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
