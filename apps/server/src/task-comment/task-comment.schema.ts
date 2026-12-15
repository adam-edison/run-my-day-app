import { sql } from 'drizzle-orm';
import { bigint, check, index, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from '../task/task.schema';

export const taskComment = pgTable(
  'task_comment',
  {
    ...createSharedColumns(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    text: text('text').notNull(),
  },
  table => [
    check('task_comment_text_is_nonblank', sql`${table.text} <> ''`),
    index('task_comment_task_id_created_at_sequence_index').on(
      table.taskId,
      table.createdAt,
      table.sequence
    ),
    index('task_comment_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
