import { sql } from 'drizzle-orm';
import { check, index, pgTable } from 'drizzle-orm/pg-core';

import {
  createArchivableItemColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const routine = pgTable('routine', createArchivableItemColumns(), table => [
  check('routine_name_is_nonblank', sql`${table.name} <> ''`),
  index('routine_user_id_created_at_sequence_index').on(
    table.userId,
    table.createdAt,
    table.sequence
  ),
  createSignedInUserPolicy(table.userId),
]).enableRLS();
