import { pgTable, text } from 'drizzle-orm/pg-core';

import {
  createSharedColumns,
  createSignedInUserPolicy,
} from '../../src/database/user-data-table.schema';

export const testRow = pgTable(
  'test_row',
  {
    ...createSharedColumns(),
    label: text('label').notNull(),
  },
  table => [createSignedInUserPolicy(table.userId)]
);
