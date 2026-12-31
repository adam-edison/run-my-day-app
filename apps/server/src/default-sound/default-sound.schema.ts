import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text, unique } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const defaultSound = pgTable(
  'default_sound',
  {
    ...createSharedColumns(),
    sound: text('sound').notNull().default('correct'),
    volume: integer('volume').notNull().default(100),
  },
  table => [
    unique('default_sound_user_id_unique').on(table.userId),
    check('default_sound_sound_is_nonblank', sql`${table.sound} <> ''`),
    check('default_sound_volume_is_in_range', sql`${table.volume} between 0 and 100`),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
