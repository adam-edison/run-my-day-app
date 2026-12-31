import { sql } from 'drizzle-orm';
import { boolean, check, index, pgTable } from 'drizzle-orm/pg-core';

import {
  createArchivableItemColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

const routineTableColumns = {
  ...createArchivableItemColumns(),
  announcesStart: boolean('announces_start').notNull().default(true),
  announcesEnd: boolean('announces_end').notNull().default(true),
};

export const routine = pgTable('routine', routineTableColumns, table => [
  check('routine_name_is_nonblank', sql`${table.name} <> ''`),
  index('routine_user_id_created_at_sequence_index').on(
    table.userId,
    table.createdAt,
    table.sequence
  ),
  createSignedInUserPolicy(table.userId),
]).enableRLS();
