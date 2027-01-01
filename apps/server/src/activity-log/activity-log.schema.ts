import { sql } from 'drizzle-orm';
import { bigint, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

const playedRun = sql`coalesce(changes ->> 'outerRunId', changes ->> 'runId')`;
const startMoment = sql`(occurred_at at time zone 'UTC')`;
const skippedAfterSeconds = sql`(changes ->> 'skippedAfterMilliseconds')::double precision / 1000`;
const realSeconds = sql`(changes ->> 'realSeconds')::double precision`;
const pausedSeconds = sql`(changes ->> 'pausedSeconds')::double precision`;
const playedSeconds = sql`coalesce(${skippedAfterSeconds}, ${realSeconds} + ${pausedSeconds})`;

export const activityLog = pgTable.withRLS(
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
    playedTaskId: uuid('played_task_id').generatedAlwaysAs(
      sql`case when event_type = 'run' then (changes ->> 'taskId')::uuid end`
    ),
    playedAt: timestamp('played_at').generatedAlwaysAs(
      sql`case when event_type = 'run' then ${startMoment} + make_interval(secs => ${playedSeconds}) end`
    ),
    playedRunId: uuid('played_run_id').generatedAlwaysAs(
      sql`case when event_type = 'run' then ${playedRun}::uuid end`
    ),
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
    index('activity_log_played_task_index')
      .on(table.userId, table.playedTaskId, table.playedAt, table.sequence)
      .where(sql`${table.playedTaskId} is not null`),
    index('activity_log_played_run_index')
      .on(table.userId, table.playedRunId, table.playedTaskId)
      .where(sql`${table.playedRunId} is not null`),
    createSignedInUserPolicy(table.userId),
  ]
);
