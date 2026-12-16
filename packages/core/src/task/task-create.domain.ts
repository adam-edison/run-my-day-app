import { z } from 'zod';

import { type Task, type TaskRejection, taskTitleSchema } from './task.domain';

export const createTaskRequestSchema = z.strictObject({
  title: taskTitleSchema,
  operationId: z.uuid().optional(),
});

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type CreateTaskResult =
  { type: 'created'; task: Task } | { type: 'rejected'; rejection: TaskRejection };

export interface TaskCreateApiInterface {
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

export type TaskSaveEvent =
  | { type: 'saved'; task: Task }
  | { type: 'saveRefused'; rejection: TaskRejection }
  | { type: 'saveUnconfirmed' };
