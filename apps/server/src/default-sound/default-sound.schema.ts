import { sql } from 'drizzle-orm';
import { check, pgTable, text, unique } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const defaultSound = pgTable(
  'default_sound',
  {
    ...createSharedColumns(),
    sound: text('sound').notNull().default('correct'),
  },
  table => [
    unique('default_sound_user_id_unique').on(table.userId),
    check('default_sound_sound_is_nonblank', sql`${table.sound} <> ''`),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
