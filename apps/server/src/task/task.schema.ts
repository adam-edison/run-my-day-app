import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

const titleWhitespace = sql.raw(
  String.raw`U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'`
);

export const task = pgTable(
  'task',
  {
    ...createSharedColumns(),
    id: uuid('id').defaultRandom().primaryKey(),
    title: text('title').notNull(),
  },
  table => [
    check(
      'task_title_is_trimmed_and_nonblank',
      sql`${table.title} <> '' AND ${table.title} = btrim(${table.title}, ${titleWhitespace})`
    ),
    index('task_user_id_created_at_id_index').on(table.userId, table.createdAt, table.id),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
