import { index, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

import { user } from '../database/authentication.schema';
import { createSignedInUserPolicy } from '../database/user-data-table.schema';
import { tag } from '../label/label.schema';
import { task } from './task.schema';

export const taskTag = pgTable(
  'task_tag',
  {
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tag.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  table => [
    primaryKey({ columns: [table.taskId, table.tagId] }),
    index('task_tag_user_id_index').on(table.userId),
    index('task_tag_tag_id_index').on(table.tagId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
