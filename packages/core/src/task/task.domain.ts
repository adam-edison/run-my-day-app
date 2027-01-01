import { z } from 'zod';

import { type DayAndTimeHistory, primaryTimeZoneSchema } from '../day-and-time/day-and-time.domain';
import { categoryIdSchema, tagIdsSchema } from '../label/label.domain';
import { stepMusicSchema } from '../run-music/music-setting.domain';
import { optionalRepeatSchema } from './repeat.domain';
import { createRequiredTextSchemas } from './required-text.domain';
import {
  elapsedSecondsSchema,
  finishedLoopsSchema,
  finishedOuterRoundsSchema,
  stepEstimateSecondsSchema,
  stepLoopCountSchema,
  timeSpentSecondsSchema,
} from './step-limits.domain';
import { startSoundListSchema } from './start-sound.domain';
import { taskPrioritySchema } from './task-priority.domain';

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

export const taskStatusSchema = z.enum(['ready', 'started', 'done', 'canceled', 'archived']);

export const stepStatusSchema = z.enum(['ready', 'current', 'background', 'interrupted', 'done']);

export const taskStatusLabels: Record<z.infer<typeof taskStatusSchema>, string> = {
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
};

export const defaultStepEstimateSeconds = 300;

export const taskTitleSchema = titleSchemas.request;

export const dueSchema = z
  .strictObject({
    date: dueDateSchema,
    time: dueTimeSchema.nullable(),
    timeZone: primaryTimeZoneSchema.optional(),
    isOptional: z.boolean().catch(false),
  })
  .refine(({ time, timeZone }) => time !== null || timeZone === undefined, {
    error: 'Set the due time first.',
    path: ['timeZone'],
  });

export const optionalDueSchema = dueSchema.nullable();

export const dueDraftSchema = z
  .strictObject({
    date: z.string().trim(),
    time: z.string().trim(),
    timeZone: z.string().optional(),
    isOptional: z.boolean(),
  })
  .refine(({ date, time }) => date !== '' || time === '', {
    error: 'Set the due date first.',
    path: ['time'],
  })
  .transform(({ date, time, timeZone, isOptional }): z.input<typeof optionalDueSchema> => {
    const zoneFields = time === '' || timeZone === undefined ? {} : { timeZone };
    return date === '' ? null : { date, time: time || null, ...zoneFields, isOptional };
  })
  .pipe(optionalDueSchema);

export const groupPositionSchema = z.int().min(0).default(0);

export const parentGroupIdSchema = z.uuid().nullable().optional();

export const stepGroupSchema = z.strictObject({
  id: z.uuid(),
  name: titleSchemas.stored,
  loopCount: stepLoopCountSchema,
  position: groupPositionSchema,
  parentGroupId: parentGroupIdSchema,
});

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
  loopCount: stepLoopCountSchema,
  waitForDone: z.boolean(),
  announcesStart: z.boolean().optional(),
  startSounds: startSoundListSchema.optional(),
  music: stepMusicSchema.optional(),
  runsInBackground: z.boolean().optional(),
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
  elapsedSeconds: elapsedSecondsSchema.optional(),
  finishedOuterRounds: finishedOuterRoundsSchema,
  finishedRounds: finishedLoopsSchema,
  finishedLoops: finishedLoopsSchema,
  groupId: z.uuid().nullable(),
});

export const completionCountSchema = z.int().nonnegative();

export const postponeCountSchema = z.int().nonnegative();

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  categoryId: categoryIdSchema.optional(),
  tagIds: tagIdsSchema.optional(),
  notes: taskNotesSchema,
  announcesResuming: z.boolean().optional(),
  extraCompletions: z.boolean().optional(),
  groups: z.array(stepGroupSchema).default([]),
  steps: z.array(stepSchema).min(1),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
  lastCompletedAt: z.iso.datetime().nullable(),
  completionCount: completionCountSchema.default(0),
  postponeCount: postponeCountSchema.optional(),
  statusBeforeDone: taskStatusSchema.optional(),
});

export const taskListSchema = z.array(taskSchema);

export const savedTaskSchema = z.strictObject({
  task: taskSchema,
  editEventId: z.uuid().nullable(),
});

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type StepStatus = z.infer<typeof stepStatusSchema>;

export type StepGroup = z.infer<typeof stepGroupSchema>;

export type Step = z.infer<typeof stepSchema>;

export type Due = z.infer<typeof dueSchema>;

export type DueDraft = z.input<typeof dueDraftSchema>;
export type Task = z.infer<typeof taskSchema>;

export type SavedTask = z.infer<typeof savedTaskSchema>;

export type DueStatus = 'overdue' | 'dueToday' | 'dueLater';

export interface DueTextInput {
  due: Due;
  today: string;
}

export interface RowDueTextInput extends DueTextInput {
  dayStartsAt: string;
}

export interface DueStatusInput {
  due: Due;
  history: DayAndTimeHistory;
  now: string;
}

export type CompletionMoment = Omit<DueStatusInput, 'due'>;

export interface DayMoment extends CompletionMoment {
  today: string;
}

export type NextDueTask = { type: 'moved'; task: Task } | { type: 'ended' };
