import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import {
  createKnownValueCheck,
  createSharedColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import { task } from '../task/task.schema';

export const taskImage = pgTable(
  'task_image',
  {
    ...createSharedColumns(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    storageKey: text('storage_key').notNull().unique(),
    contentType: text('content_type').notNull(),
  },
  table => [
    createKnownValueCheck('task_image_content_type_is_known', table.contentType, [
      'image/jpeg',
      'image/png',
    ]),
    index('task_image_task_id_index').on(table.taskId),
    index('task_image_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
