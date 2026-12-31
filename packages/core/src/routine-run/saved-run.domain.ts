import { z } from 'zod';

import { markStepDoneRequestSchema } from '../task/task-request.domain';
import { taskViewSchema } from '../task-view/task-view.domain';
import { innerRunSchema } from './inner-run.domain';
import {
  innerRunRecordSchema,
  pauseChangeSchema,
  stepExtensionSchema,
  stepRunRecordSchema,
} from './run-record.domain';
import { runSourceSchema } from './run-source.domain';

const countSchema = z.int().nonnegative();

const secondsSchema = z.number().nonnegative();

const momentSchema = z.int();

const idSchema = z.string();

const idsSchema = z.array(idSchema);

const runGroupSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  roundNumber: countSchema,
  roundCount: countSchema,
  estimateSeconds: secondsSchema,
});

const announcementFields = {
  announcesStart: z.boolean().optional(),
  announcesEnd: z.boolean().optional(),
};

const runRoutineSchema = z.strictObject({
  key: z.string(),
  name: z.string(),
  routineId: z.string().optional(),
  runId: z.string().optional(),
  ...announcementFields,
});

export const taskOriginSchema = z.strictObject({
  runId: z.string(),
  source: runSourceSchema,
  name: z.string(),
  position: countSchema,
});

const taskReturnSchema = z.strictObject({ origin: taskOriginSchema, skippedStepIds: idsSchema });

export const runStepSchema = z.strictObject({
  entryKey: z.string(),
  routines: z.array(runRoutineSchema),
  taskId: z.string(),
  taskTitle: z.string(),
  completionCount: countSchema,
  stepId: z.string(),
  stepTitle: z.string(),
  estimateSeconds: secondsSchema,
  waitForDone: z.boolean(),
  runsInBackground: z.boolean().optional(),
  loopNumber: countSchema,
  loopCount: countSchema,
  groups: z.array(runGroupSchema),
  announcesStart: z.boolean().optional(),
  announcesResuming: z.boolean().optional(),
  isResumed: z.boolean().optional(),
  returned: taskReturnSchema.optional(),
  secondsBeforeSkip: countSchema.optional(),
});

const downtimeSchema = z.strictObject({ startedAt: momentSchema, endedAt: momentSchema });

export const stepSaveSchema = z.strictObject({
  request: markStepDoneRequestSchema,
  stepTitle: z.string(),
});

const runViewSchema = taskViewSchema.pick({
  id: true,
  filter: true,
  sorts: true,
  manualOrder: true,
  limit: true,
});

const plannedTaskSchema = z.strictObject({
  entryKey: z.string(),
  taskId: idSchema,
  steps: z.array(runStepSchema),
  saves: z.array(stepSaveSchema),
});

const runPlaceSchema = z.strictObject({
  place: countSchema,
  routines: z.array(runRoutineSchema),
  view: runViewSchema.nullable(),
  tasks: z.array(plannedTaskSchema),
});

export const savedRunSchema = z.strictObject({
  runId: z.uuid(),
  source: runSourceSchema,
  name: z.string(),
  ...announcementFields,
  timeZone: z.string(),
  steps: z.array(runStepSchema),
  places: z.array(runPlaceSchema).optional(),
  currentIndex: countSchema,
  currentStartedAt: momentSchema,
  pausedAt: momentSchema.nullable(),
  pauseSeconds: secondsSchema.nullable().optional(),
  pausedMilliseconds: z.int(),
  extendedMilliseconds: countSchema.optional(),
  runStartedAt: z.iso.datetime(),
  stepRuns: z.array(stepRunRecordSchema),
  pauseChanges: z.array(pauseChangeSchema).optional(),
  downtimes: z.array(downtimeSchema).optional(),
  extensions: z.array(stepExtensionSchema).optional(),
  skippedIndexes: z.array(countSchema).optional(),
  awayTaskIds: idsSchema.optional(),
  stoppedTaskIds: idsSchema.optional(),
  busyTaskIds: idsSchema.optional(),
  innerRuns: z.array(innerRunSchema).optional(),
  innerRunRecords: z.array(innerRunRecordSchema).optional(),
  saves: z.array(stepSaveSchema),
  savedAt: momentSchema,
});

export type RunGroup = z.infer<typeof runGroupSchema>;

export type RunRoutine = z.infer<typeof runRoutineSchema>;

export type RunStep = z.infer<typeof runStepSchema>;

export type Downtime = z.infer<typeof downtimeSchema>;

export type StepSave = z.infer<typeof stepSaveSchema>;

export type RunView = z.infer<typeof runViewSchema>;

export type PlannedTask = z.infer<typeof plannedTaskSchema>;

export type RunPlace = z.infer<typeof runPlaceSchema>;

export type SavedRun = z.infer<typeof savedRunSchema>;

export type RunPosition = Pick<SavedRun, 'steps' | 'currentIndex' | 'currentStartedAt'>;
