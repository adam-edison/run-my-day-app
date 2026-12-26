import { jsonb, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import type { AppliedCompletion } from './applied-change.domain';

export const appliedChange = pgTable(
  'applied_change',
  {
    ...createSharedColumns(),
    changeId: uuid('change_id').notNull(),
    completion: jsonb('completion').$type<AppliedCompletion>(),
  },
  table => [
    unique('applied_change_user_id_change_id_unique').on(table.userId, table.changeId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
