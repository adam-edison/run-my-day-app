import { z } from 'zod';

import { markStepDoneRequestSchema } from '../task/task-request.domain';
import {
  innerRunRecordSchema,
  pauseChangeSchema,
  type RoutineRunFields,
  routineRunFieldsSchema,
  stepExtensionSchema,
  stepRunRecordSchema,
} from './run-record.domain';
import { runSourceSchema } from './run-source.domain';

const countSchema = z.int().nonnegative();

const secondsSchema = z.number().nonnegative();

const momentSchema = z.int();

const runGroupSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  roundNumber: countSchema,
  roundCount: countSchema,
  estimateSeconds: secondsSchema,
});

const runRoutineSchema = z.strictObject({
  key: z.string(),
  name: z.string(),
  routineId: z.string().optional(),
  runId: z.string().optional(),
});

const runStepSchema = z.strictObject({
  entryKey: z.string(),
  routines: z.array(runRoutineSchema),
  taskId: z.string(),
  taskTitle: z.string(),
  completionCount: countSchema,
  stepId: z.string(),
  stepTitle: z.string(),
  estimateSeconds: secondsSchema,
  waitForDone: z.boolean(),
  loopNumber: countSchema,
  loopCount: countSchema,
  group: runGroupSchema.nullable(),
});

const innerRunSchema = z.strictObject({
  run: routineRunFieldsSchema,
  earlierStepRunCount: countSchema,
});

const downtimeSchema = z.strictObject({ startedAt: momentSchema, endedAt: momentSchema });

const stepSaveSchema = z.strictObject({
  request: markStepDoneRequestSchema,
  stepTitle: z.string(),
});

export const savedRunSchema = z.strictObject({
  runId: z.uuid(),
  source: runSourceSchema,
  name: z.string(),
  timeZone: z.string(),
  steps: z.array(runStepSchema),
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
  innerRuns: z.array(innerRunSchema).optional(),
  innerRunRecords: z.array(innerRunRecordSchema).optional(),
  saves: z.array(stepSaveSchema),
  savedAt: momentSchema,
});

export type RunGroup = z.infer<typeof runGroupSchema>;

export type RunRoutine = z.infer<typeof runRoutineSchema>;

export type RunStep = z.infer<typeof runStepSchema>;

export type InnerRun = z.infer<typeof innerRunSchema>;

export type Downtime = z.infer<typeof downtimeSchema>;

export type StepSave = z.infer<typeof stepSaveSchema>;

export type SavedRun = z.infer<typeof savedRunSchema>;

type RunSavedWithoutSource = Omit<SavedRun, 'source' | 'name'> & RoutineRunFields;

export type StoredRun = SavedRun | RunSavedWithoutSource;
