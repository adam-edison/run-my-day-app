import { boolean, pgTable, unique } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const announcementSettings = pgTable(
  'announcement_settings',
  {
    ...createSharedColumns(),
    announcesFreeTime: boolean('announces_free_time').notNull().default(true),
  },
  table => [
    unique('announcement_settings_user_id_unique').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
