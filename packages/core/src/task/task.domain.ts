import { z } from 'zod';

import type { DayAndTimeHistory, DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import { isEndOnOrAfterDue, isRepeatComingDue } from './repeat-coming-due.helpers';
import { optionalRepeatSchema } from './repeat.domain';
import { hasUniqueStepIds } from './step-request.helpers';
import { taskPrioritySchema } from './task-priority.domain';

export function createRequiredTextSchemas(fieldWord: string) {
  const canonical = z
    .string()
    .min(1, `Enter a ${fieldWord}.`)
    .refine(
      text => !text.includes('\0'),
      `Remove the unsupported character from the ${fieldWord}.`
    );
  const stored = canonical.refine(text => text === text.trim(), 'Remove surrounding whitespace.');
  const request = z.string().trim().pipe(canonical);
  return { stored, request };
}

const titleSchemas = createRequiredTextSchemas('title');

const storedTitleSchema = titleSchemas.stored;

export const maxStepEstimateSeconds = 24 * 60 * 60;

export const stepEstimateSecondsSchema = z
  .int()
  .min(1, 'Enter at least 1 second.')
  .max(maxStepEstimateSeconds, 'A step can be at most 24 hours.');

export const dueDateSchema = z.iso.date('Enter the date as year-month-day, such as 2026-12-18.');

export const dueTimeSchema = z.iso.time({
  precision: -1,
  error: 'Enter the time as hours:minutes, such as 17:00.',
});
export const timeSpentSecondsSchema = z.int().positive().max(2_147_483_647).nullable();

export const taskStatusSchema = z.enum([
  'inbox',
  'backlog',
  'ready',
  'started',
  'done',
  'canceled',
]);

export const stepStatusSchema = z.enum([
  'ready',
  'current',
  'background',
  'interrupted',
  'done',
  'skipped',
]);

export const taskStatusLabels: Record<z.infer<typeof taskStatusSchema>, string> = {
  inbox: 'Inbox',
  backlog: 'Backlog',
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
};

export const stepStatusLabels: Record<z.infer<typeof stepStatusSchema>, string> = {
  ready: 'Ready',
  current: 'Current',
  background: 'Background',
  interrupted: 'Interrupted',
  done: 'Done',
  skipped: 'Skipped',
};

export const defaultStepEstimateSeconds = 300;

export const taskTitleSchema = titleSchemas.request;

export const dueSchema = z.strictObject({ date: dueDateSchema, time: dueTimeSchema.nullable() });

const optionalDueSchema = dueSchema.nullable();

export const dueDraftSchema = z
  .strictObject({ date: z.string().trim(), time: z.string().trim() })
  .refine(({ date, time }) => date !== '' || time === '', {
    error: 'Set the due date first.',
    path: ['time'],
  })
  .transform(({ date, time }) => (date === '' ? null : { date, time: time || null }))
  .pipe(optionalDueSchema);

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
});

const repeatNeedsDue = { error: 'Enter a due date for this repeat.', path: ['due', 'date'] };

export const neverDueAgainMessage = 'This task would never come due again.';

const repeatNeverDue = { error: neverDueAgainMessage, path: ['due', 'date'] };

export const endBeforeDueMessage = 'Choose an end date after the due date.';

const repeatEndsBeforeDue = { error: endBeforeDueMessage, path: ['due', 'date'] };

const taskChangesShape = {
  title: taskTitleSchema,
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  steps: z.array(stepRequestSchema).min(1).refine(hasUniqueStepIds, 'Each step can appear once.'),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
};

export const taskDraftSchema = z
  .strictObject({ ...taskChangesShape, due: dueDraftSchema })
  .refine(hasDueForRepeat, repeatNeedsDue)
  .refine(isRepeatComingDue, repeatNeverDue)
  .refine(isEndOnOrAfterDue, repeatEndsBeforeDue);

const chosenTaskStatusSchema = taskStatusSchema.exclude(['done']);

export const updateTaskRequestSchema = taskIdRequestSchema
  .extend(taskChangesShape)
  .extend({
    status: chosenTaskStatusSchema.optional(),
    editEventId: z.uuid().nullable().default(null),
  })
  .refine(hasDueForRepeat, repeatNeedsDue)
  .refine(isRepeatComingDue, repeatNeverDue)
  .refine(isEndOnOrAfterDue, repeatEndsBeforeDue);

const stepProgressSchema = z.strictObject({
  id: z.uuid(),
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
});

const taskProgressShape = {
  status: taskStatusSchema,
  steps: z.array(stepProgressSchema),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
};

export const taskProgressSchema = z.strictObject(taskProgressShape);

export const restoreProgressRequestSchema = taskIdRequestSchema
  .extend(taskProgressShape)
  .refine(hasDueForRepeat, repeatNeedsDue);

export const markStepDoneRequestSchema = taskIdRequestSchema.extend({
  stepId: z.uuid(),
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  steps: z.array(stepSchema).min(1),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
});

export const taskListSchema = z.array(taskSchema);

export const savedTaskSchema = z.strictObject({
  task: taskSchema,
  editEventId: z.uuid().nullable(),
});

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskResult =
  { type: 'created'; task: Task } | { type: 'rejected'; rejection: TaskRejection };

export interface TaskCreateApiInterface {
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

export type TaskSaveEvent =
  | { type: 'saved'; task: Task }
  | { type: 'saveRefused'; rejection: TaskRejection }
  | { type: 'saveUnconfirmed' };

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type ChosenTaskStatus = z.infer<typeof chosenTaskStatusSchema>;

export type StepStatus = z.infer<typeof stepStatusSchema>;

export type TaskOutcome = 'complete' | 'skipped' | 'open';

export type StepRequest = z.infer<typeof stepRequestSchema>;

export type MarkStepDoneRequest = z.infer<typeof markStepDoneRequestSchema>;

export type TaskProgress = z.infer<typeof taskProgressSchema>;

export type RestoreProgressRequest = z.infer<typeof restoreProgressRequestSchema>;

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export type Step = z.infer<typeof stepSchema>;

export type Due = z.infer<typeof dueSchema>;

export type DueDraft = z.input<typeof dueDraftSchema>;
export type StepUpdate = StepRequest & Pick<Step, 'status' | 'timeSpentSeconds'>;

export type Task = z.infer<typeof taskSchema>;

export type SavedTask = z.infer<typeof savedTaskSchema>;

export type DueStatus = 'overdue' | 'dueToday' | 'dueLater';

export interface DueTextInput {
  due: Due;
  calendarToday: string;
}

export interface DueStatusInput {
  due: Due;
  history: DayAndTimeHistory;
  now: string;
}

export type DateShortcut = 'today' | 'tomorrow' | 'nextWeek' | 'nextMonth';

export interface WeekdayHeader {
  day: DayOfTheWeek;
  letter: string;
}

export type CompletionMoment = Omit<DueStatusInput, 'due'>;

export type NextDueTask = { type: 'moved'; task: Task } | { type: 'ended' };

function hasDueForRepeat({ due, repeat }: { due: unknown; repeat: unknown }): boolean {
  return repeat === null || due !== null;
}
