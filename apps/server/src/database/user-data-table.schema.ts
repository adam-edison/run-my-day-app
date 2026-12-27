import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  pgPolicy,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './authentication.schema';
import { createCreatedAtColumn, createUpdatedAtColumn } from './timestamp-columns.schema';

const signedInUserId = sql`signed_in_user_id()`;

export function createSharedColumns() {
  return {
    id: uuid('id').primaryKey().defaultRandom(),
    createdAt: createCreatedAtColumn(),
    updatedAt: createUpdatedAtColumn(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  };
}

export function createArchivableItemColumns() {
  return {
    ...createSharedColumns(),
    name: text('name').notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
  };
}

export function createSignedInUserPolicy(userId: AnyPgColumn) {
  return pgPolicy('row_of_signed_in_user', {
    for: 'all',
    using: sql`${userId} = ${signedInUserId}`,
    withCheck: sql`${userId} = ${signedInUserId}`,
  });
}

export function createKnownValueCheck(name: string, column: AnyPgColumn, values: string[]) {
  const quotedValues = values.map(value => `'${value}'`).join(', ');
  return check(name, sql`${column} in (${sql.raw(quotedValues)})`);
}
