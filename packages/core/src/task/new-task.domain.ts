import { z } from 'zod';

import { optionalRepeatSchema } from './repeat.domain';
import { taskPrioritySchema } from './task-priority.domain';
import {
  dueDraftSchema,
  optionalDueSchema,
  taskStatusSchema,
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
  priority: taskPrioritySchema.default('none'),
  due: optionalDueSchema.default(null),
  repeat: optionalRepeatSchema.default(null),
});

export const createTaskRequestSchema = withRepeatRules(createTaskShape);

const newTaskDraftShape = z.strictObject({
  title: taskTitleSchema,
  status: newTaskStatusSchema,
  priority: taskPrioritySchema,
  due: dueDraftSchema,
  repeat: optionalRepeatSchema,
});

export const newTaskDraftSchema = withRepeatRules(newTaskDraftShape);

export interface NewTaskErrors {
  titleError: string | null;
  dueError: string | null;
}

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type CreateTaskInput = z.input<typeof createTaskRequestSchema>;

export type NewTaskStatus = z.infer<typeof newTaskStatusSchema>;

export type NewTaskDraft = z.input<typeof newTaskDraftSchema>;

export const emptyNewTaskDraft: NewTaskDraft = {
  title: '',
  status: 'inbox',
  priority: 'none',
  due: { date: '', time: '' },
  repeat: null,
};
