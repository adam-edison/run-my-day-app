import { index, integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { task } from '../task/task.schema';
import { project } from './project.schema';

export const projectTask = pgTable(
  'project_task',
  {
    ...createSharedColumns(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => project.id, { onDelete: 'cascade' }),
    taskId: uuid('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  table => [
    unique('project_task_project_id_position_unique').on(table.projectId, table.position),
    unique('project_task_task_id_unique').on(table.taskId),
    index('project_task_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
