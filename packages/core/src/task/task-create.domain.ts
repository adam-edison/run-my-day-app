import { z } from 'zod';

import { categoryIdSchema, tagIdsSchema } from '../label/label.domain';
import { newTaskStatusSchema } from './new-task.domain';
import { optionalRepeatSchema } from './repeat.domain';
import { taskPrioritySchema } from './task-priority.domain';
import { optionalDueSchema, type Task, type TaskRejection, taskTitleSchema } from './task.domain';
import { withRepeatRules } from './task-request.domain';

const createTaskShape = z.strictObject({
  title: taskTitleSchema,
  status: newTaskStatusSchema.default('ready'),
  priority: taskPrioritySchema.default('none'),
  categoryId: categoryIdSchema.default(null),
  tagIds: tagIdsSchema.default([]),
  due: optionalDueSchema.default(null),
  repeat: optionalRepeatSchema.default(null),
  operationId: z.uuid().optional(),
  stepId: z.uuid().optional(),
});

export const createTaskRequestSchema = withRepeatRules(createTaskShape);

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type CreateTaskInput = z.input<typeof createTaskRequestSchema>;

export type CreateTaskResult =
  { type: 'created'; task: Task } | { type: 'rejected'; rejection: TaskRejection };

export interface TaskCreateApiInterface {
  createTask(request: CreateTaskInput, signal: AbortSignal): Promise<CreateTaskResult>;
}

export type TaskSaveEvent =
  | { type: 'saved'; task: Task }
  | { type: 'saveRefused'; rejection: TaskRejection }
  | { type: 'saveUnconfirmed' };
