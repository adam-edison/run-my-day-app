import { z } from 'zod';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { hasDueForRepeat } from './task-due.helpers';
import { optionalRepeatSchema, repeatDraftSchema } from './repeat.domain';

const canonicalTitleSchema = z
  .string()
  .min(1, 'Enter a title.')
  .refine(
    title => !title.includes('\0'),
    "The title contains a hidden character that can't be saved. Retype the pasted text."
  );

const storedTitleSchema = canonicalTitleSchema.refine(
  title => title === title.trim(),
  'Remove surrounding whitespace.'
);

const taskNotesSchema = z
  .string()
  .refine(
    notes => !notes.includes('\0'),
    "The notes contain a hidden character that can't be saved. Retype the pasted text."
  );

const estimateSecondsSchema = z.int().positive();

const dueDateSchema = z.iso.date('Enter the date as year-month-day, such as 2026-12-18.');

const dueTimeSchema = z.iso.time({
  precision: -1,
  error: 'Enter the time as hours:minutes, such as 17:00.',
});
const timeSpentSecondsSchema = z.int().positive().nullable();

export const taskStatusSchema = z.enum([
  'inbox',
  'backlog',
  'ready',
  'started',
  'done',
  'canceled',
]);

export const taskPrioritySchema = z.enum(['none', 'low', 'medium', 'high', 'urgent']);

export const stepStatusSchema = z.enum([
  'ready',
  'current',
  'background',
  'interrupted',
  'done',
  'skipped',
]);

export const defaultStepEstimateSeconds = 300;

export const taskTitleSchema = z.string().trim().pipe(canonicalTitleSchema);

export const dueSchema = z.strictObject({ date: dueDateSchema, time: dueTimeSchema.nullable() });

const optionalDueSchema = dueSchema.nullable();

export const dueDraftSchema = z
  .strictObject({ date: z.string().trim(), time: z.string().trim() })
  .refine(({ date, time }) => date !== '' || time === '', {
    error: 'Enter a due date for this time.',
    path: ['time'],
  })
  .transform(({ date, time }) => (date === '' ? null : { date, time: time || null }))
  .pipe(optionalDueSchema);

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: estimateSecondsSchema,
});

const repeatNeedsDue = {
  error: 'Enter a due date for this repeat.',
  path: ['due', 'date'],
};

const taskChangesShape = {
  title: taskTitleSchema,
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  notes: taskNotesSchema.optional(),
  steps: z.array(stepRequestSchema).min(1),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
};

export const taskDraftSchema = z
  .strictObject({ ...taskChangesShape, due: dueDraftSchema, repeat: repeatDraftSchema })
  .refine(hasDueForRepeat, repeatNeedsDue);

export const updateTaskRequestSchema = taskIdRequestSchema
  .extend(taskChangesShape)
  .refine(hasDueForRepeat, repeatNeedsDue);

export const markStepDoneRequestSchema = taskIdRequestSchema.extend({
  stepId: z.uuid(),
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: estimateSecondsSchema,
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  notes: taskNotesSchema,
  steps: z.array(stepSchema).min(1),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
});

export const taskListSchema = z.array(taskSchema);

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export type ChosenTaskStatus = Exclude<TaskStatus, 'done'>;

export type StepStatus = z.infer<typeof stepStatusSchema>;

export type TaskOutcome = 'complete' | 'skipped' | 'open';

export type StepRequest = z.infer<typeof stepRequestSchema>;

export type MarkStepDoneRequest = z.infer<typeof markStepDoneRequestSchema>;

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export type Step = z.infer<typeof stepSchema>;

export type Due = z.infer<typeof dueSchema>;

export type DueDraft = z.input<typeof dueDraftSchema>;

export type StepUpdate = StepRequest & Pick<Step, 'status' | 'timeSpentSeconds'>;

export type Task = z.infer<typeof taskSchema>;

export type DueStatus = 'overdue' | 'dueToday' | 'dueLater';

export interface DueTextInput {
  due: Due;
  dueDay: string;
  today: string;
}

export interface DueStatusInput {
  due: Due;
  history: DayAndTimeHistory;
  now: string;
}

export interface CompletionMoment {
  history: DayAndTimeHistory;
  now: string;
}
