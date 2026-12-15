import { z } from 'zod';

import { optionalRepeatSchema } from './repeat.domain';
import {
  dueDraftSchema,
  optionalDueSchema,
  taskStatusSchema,
  type TaskSaveEvent,
  taskTitleSchema,
  withRepeatRules,
} from './task.domain';

export const newTaskStatusSchema = taskStatusSchema.extract([
  'inbox',
  'backlog',
  'ready',
  'started',
]);

const createTaskShape = z.strictObject({
  title: taskTitleSchema,
  status: newTaskStatusSchema.default('ready'),
  due: optionalDueSchema.default(null),
  repeat: optionalRepeatSchema.default(null),
});

export const createTaskRequestSchema = withRepeatRules(createTaskShape);

const newTaskDraftShape = z.strictObject({
  title: taskTitleSchema,
  status: newTaskStatusSchema,
  due: dueDraftSchema,
  repeat: optionalRepeatSchema,
});

export const newTaskDraftSchema = withRepeatRules(newTaskDraftShape);

export interface OpenSavedTaskInput {
  context: { opensTask: boolean };
  event: { type: string };
}

export type SavedTaskEvent = Extract<TaskSaveEvent, { type: 'saved' }>;

export interface NewTaskErrors {
  titleError: string | null;
  dueError: string | null;
}

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type CreateTaskInput = z.input<typeof createTaskRequestSchema>;

export type NewTaskStatus = z.infer<typeof newTaskStatusSchema>;

export type NewTaskDraft = z.input<typeof newTaskDraftSchema>;
