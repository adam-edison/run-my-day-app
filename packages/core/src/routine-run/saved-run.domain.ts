import { z } from 'zod';

import { innerRunSchema } from './inner-run.domain';
import { nextBlockSchema, runBlockSchema } from './run-block.domain';
import {
  innerRunRecordSchema,
  pauseChangeSchema,
  type RoutineRunFields,
  stepExtensionSchema,
  stepRunRecordSchema,
} from './run-record.domain';
import { stepSaveSchema } from './run-save.domain';
import { runSourceSchema } from './run-source.domain';
import { runStepSchema } from './run-step.domain';

const countSchema = z.int().nonnegative();

const secondsSchema = z.number().nonnegative();

const momentSchema = z.int();

const idSchema = z.string();

const idsSchema = z.array(idSchema);

const downtimeSchema = z.strictObject({ startedAt: momentSchema, endedAt: momentSchema });

const routineOwnerShape = { routineRunId: z.string().optional() };

const [pausedSchema, resumedSchema] = pauseChangeSchema.options;

const ownedStepRunSchema = stepRunRecordSchema.safeExtend(routineOwnerShape);

const ownedPauseChangeSchema = z.discriminatedUnion('type', [
  pausedSchema.extend(routineOwnerShape),
  resumedSchema.extend(routineOwnerShape),
]);

const ownedExtensionSchema = stepExtensionSchema.extend(routineOwnerShape);

export const savedRunSchema = z.strictObject({
  runId: z.uuid(),
  source: runSourceSchema,
  name: z.string(),
  timeZone: z.string(),
  steps: z.array(runStepSchema),
  currentIndex: countSchema,
  currentStartedAt: momentSchema,
  isStepStarted: z.boolean().optional(),
  pausedAt: momentSchema.nullable(),
  pauseSeconds: secondsSchema.nullable().optional(),
  pausedMilliseconds: z.int(),
  extendedMilliseconds: countSchema.optional(),
  runStartedAt: z.iso.datetime(),
  block: runBlockSchema.nullable().optional(),
  nextBlock: nextBlockSchema.nullable().optional(),
  stepRuns: z.array(ownedStepRunSchema),
  pauseChanges: z.array(ownedPauseChangeSchema).optional(),
  downtimes: z.array(downtimeSchema).optional(),
  extensions: z.array(ownedExtensionSchema).optional(),
  skippedIndexes: z.array(countSchema).optional(),
  awayTaskIds: idsSchema.optional(),
  stoppedTaskIds: idsSchema.optional(),
  innerRuns: z.array(innerRunSchema).optional(),
  innerRunRecords: z.array(innerRunRecordSchema).optional(),
  saves: z.array(stepSaveSchema),
  savedAt: momentSchema,
});

export type Downtime = z.infer<typeof downtimeSchema>;

export type SavedRun = z.infer<typeof savedRunSchema>;

export type RunPosition = Pick<SavedRun, 'steps' | 'currentIndex' | 'currentStartedAt'>;

type RunSavedWithoutSource = Omit<SavedRun, 'source' | 'name'> & RoutineRunFields;

export type StoredRun = SavedRun | RunSavedWithoutSource;
