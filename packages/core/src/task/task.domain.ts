import { z } from 'zod';

import type { DayAndTimeHistory, DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import { optionalRepeatSchema } from './repeat.domain';
import {
  stepEstimateSecondsSchema,
  stepLoopCountSchema,
  timeSpentSecondsSchema,
} from './step-limits.domain';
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

export const taskNotesSchema = z
  .string()
  .refine(notes => !notes.includes('\0'), 'Remove the unsupported character from the notes.');

export const dueDateSchema = z.iso.date('Enter the date as year-month-day, such as 2026-12-18.');

export const dueTimeSchema = z.iso.time({
  precision: -1,
  error: 'Enter the time as hours:minutes, such as 17:00.',
});

export const taskStatusSchema = z.enum([
  'inbox',
  'ready',
  'started',
  'done',
  'canceled',
  'archived',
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
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
  archived: 'Archived',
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

export const optionalDueSchema = dueSchema.nullable();

export const dueDraftSchema = z
  .strictObject({ date: z.string().trim(), time: z.string().trim() })
  .refine(({ date, time }) => date !== '' || time === '', {
    error: 'Set the due date first.',
    path: ['time'],
  })
  .transform(({ date, time }) => (date === '' ? null : { date, time: time || null }))
  .pipe(optionalDueSchema);

export const stepGroupSchema = z.strictObject({
  id: z.uuid(),
  name: titleSchemas.stored,
  loopCount: stepLoopCountSchema,
});

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
  loopCount: stepLoopCountSchema,
  waitForDone: z.boolean(),
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
  groupId: z.uuid().nullable(),
});

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  notes: taskNotesSchema,
  groups: z.array(stepGroupSchema).default([]),
  steps: z.array(stepSchema).min(1),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
  lastCompletedAt: z.iso.datetime().nullable(),
});

export const taskListSchema = z.array(taskSchema);

export const savedTaskSchema = z.strictObject({
  task: taskSchema,
  editEventId: z.uuid().nullable(),
});

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type StepStatus = z.infer<typeof stepStatusSchema>;

export type TaskOutcome = 'complete' | 'skipped' | 'open';

export type StepGroup = z.infer<typeof stepGroupSchema>;

export type Step = z.infer<typeof stepSchema>;

export type Due = z.infer<typeof dueSchema>;

export type DueDraft = z.input<typeof dueDraftSchema>;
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
