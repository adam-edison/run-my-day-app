import { sql } from 'drizzle-orm';
import { bigint, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const activityLog = pgTable(
  'activity_log',
  {
    ...createSharedColumns(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    itemType: text('item_type').notNull(),
    itemId: uuid('item_id').notNull(),
    taskId: uuid('task_id'),
    runId: uuid('run_id'),
    eventType: text('event_type').notNull(),
    changes: jsonb('changes').notNull(),
  },
  table => [
    index('activity_log_user_id_occurred_at_sequence_index').on(
      table.userId,
      table.occurredAt,
      table.sequence
    ),
    index('activity_log_run_started_index')
      .on(table.userId, table.itemId, table.occurredAt)
      .where(sql`${table.eventType} = 'runStarted'`),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
