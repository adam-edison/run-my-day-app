import { z } from 'zod';

import { optionalRepeatSchema } from './repeat.domain';
import {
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
  due: optionalDueSchema.default(null),
  repeat: optionalRepeatSchema.default(null),
});

export const createTaskRequestSchema = withRepeatRules(createTaskShape);

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type CreateTaskInput = z.input<typeof createTaskRequestSchema>;
