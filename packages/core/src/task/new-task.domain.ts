import { z } from 'zod';

import { categoryIdSchema, tagIdsSchema } from '../label/label.domain';
import { optionalRepeatSchema } from './repeat.domain';
import { taskPrioritySchema } from './task-priority.domain';
import { dueDraftSchema, taskStatusSchema, taskTitleSchema } from './task.domain';
import { withRepeatRules } from './task-request.domain';

export const newTaskStatusSchema = taskStatusSchema.extract(['inbox', 'ready', 'started']);

const newTaskDraftShape = z.strictObject({
  title: taskTitleSchema,
  status: newTaskStatusSchema,
  priority: taskPrioritySchema,
  categoryId: categoryIdSchema,
  tagIds: tagIdsSchema,
  due: dueDraftSchema,
  repeat: optionalRepeatSchema,
});

export const newTaskDraftSchema = withRepeatRules(newTaskDraftShape);

export interface NewTaskErrors {
  titleError: string | null;
  dueError: string | null;
}

export type NewTaskStatus = z.infer<typeof newTaskStatusSchema>;

export type NewTaskDraft = z.input<typeof newTaskDraftSchema>;

export const emptyNewTaskDraft: NewTaskDraft = {
  title: '',
  status: 'inbox',
  priority: 'none',
  categoryId: null,
  tagIds: [],
  due: { date: '', time: '', isOptional: false },
  repeat: null,
};
