import { sql } from 'drizzle-orm';
import { check, index, pgTable, text } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const ownSound = pgTable(
  'own_sound',
  {
    ...createSharedColumns(),
    name: text('name').notNull(),
  },
  table => [
    check('own_sound_name_is_nonblank', sql`${table.name} <> ''`),
    index('own_sound_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
