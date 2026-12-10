import { sql } from 'drizzle-orm';
import { type AnyPgColumn, pgPolicy, timestamp, uuid } from 'drizzle-orm/pg-core';

const signedInUserId = sql`signed_in_user_id()`;

export function createSharedColumns() {
  return {
    id: uuid('id').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    userId: uuid('user_id').notNull(),
  };
}

export function createSignedInUserPolicy(userId: AnyPgColumn) {
  return pgPolicy('row_of_signed_in_user', {
    for: 'all',
    using: sql`${userId} = ${signedInUserId}`,
    withCheck: sql`${userId} = ${signedInUserId}`,
  });
}
