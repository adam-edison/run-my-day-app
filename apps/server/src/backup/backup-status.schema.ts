import { sql } from 'drizzle-orm';
import { check, pgTable, smallint, timestamp } from 'drizzle-orm/pg-core';

const ONLY_ROW_ID = 1;

export const backupStatus = pgTable(
  'backup_status',
  {
    id: smallint('id').primaryKey().default(ONLY_ROW_ID),
    backedUpAt: timestamp('backed_up_at', { withTimezone: true }).notNull(),
  },
  table => [check('backup_status_one_row', sql`${table.id} = ${sql.raw(String(ONLY_ROW_ID))}`)]
);
