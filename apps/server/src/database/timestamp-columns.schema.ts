import { timestamp } from 'drizzle-orm/pg-core';

export function createCreatedAtColumn() {
  return timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
}

export function createUpdatedAtColumn() {
  return timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
}
