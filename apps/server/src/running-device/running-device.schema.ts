import type { StoredRunningDevice } from '@run-my-day/core/running-device';
import { bigint, jsonb, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const runningDevice = pgTable(
  'running_device',
  {
    ...createSharedColumns(),
    deviceId: uuid('device_id').notNull(),
    takenAt: bigint('taken_at', { mode: 'number' }).notNull(),
    savedAt: bigint('saved_at', { mode: 'number' }).notNull(),
    runs: jsonb('runs').$type<StoredRunningDevice['runs']>().notNull(),
    background: jsonb('background').$type<StoredRunningDevice['background']>().notNull(),
    eventMemory: jsonb('event_memory')
      .$type<StoredRunningDevice['eventMemory']>()
      .notNull()
      .default({ blocks: [], toldEventIds: [] }),
  },
  table => [
    unique('running_device_user_id_unique').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
