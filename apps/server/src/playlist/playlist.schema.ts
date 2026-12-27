import { sql } from 'drizzle-orm';
import { check, index, pgTable } from 'drizzle-orm/pg-core';

import {
  createArchivableItemColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const playlist = pgTable('playlist', createArchivableItemColumns(), table => [
  check('playlist_name_is_nonblank', sql`${table.name} <> ''`),
  index('playlist_user_id_created_at_sequence_index').on(
    table.userId,
    table.createdAt,
    table.sequence
  ),
  createSignedInUserPolicy(table.userId),
]).enableRLS();
