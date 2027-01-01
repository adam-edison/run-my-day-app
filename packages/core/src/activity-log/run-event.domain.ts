import { z } from 'zod';

import { blockNameSchema } from '../block/block.domain';
import { routineNameSchema } from '../routine/routine.domain';
import { maxTimeSpentSeconds, stepEstimateSecondsSchema } from '../task/step-limits.domain';

export const pauseLengthSecondsSchema = z.int().positive();

export const addedSecondsSchema = z.int().positive();

export const doneStepCountSchema = z.int().nonnegative().optional();

export const stepRunResultSchema = z.strictObject({
  estimateSeconds: stepEstimateSecondsSchema,
  realSeconds: z.int().nonnegative().max(maxTimeSpentSeconds),
  outcome: z.enum(['done', 'skipped', 'interrupted']),
});

export const stopReasonSchema = z.enum(['viewTimeUp', 'blockEnded']);

const routinePlaceSchema = z.strictObject({ key: z.string().min(1), name: routineNameSchema });

const groupPlaceSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1),
  roundNumber: z.int().positive(),
  roundCount: z.int().positive(),
});

const stepRunPlaceSchema = z.strictObject({
  position: z.int().nonnegative(),
  entryKey: z.string().min(1),
  routines: z.array(routinePlaceSchema),
  groups: z.array(groupPlaceSchema),
  loopNumber: z.int().positive(),
  loopCount: z.int().positive(),
});

export const stepRunDetailsSchema = stepRunResultSchema.extend({
  pausedSeconds: z.int().nonnegative(),
  addedSeconds: z.int().nonnegative(),
  place: stepRunPlaceSchema,
  skippedAfterMilliseconds: z.int().nonnegative().optional(),
  stopReason: stopReasonSchema.optional(),
});

export const outerRunIdSchema = z.uuid().optional();

const runEventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemId: z.uuid(),
});

const routineEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('routine') });

const routineRunStartedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({
    runId: z.uuid(),
    outerRunId: outerRunIdSchema,
    routineName: routineNameSchema,
  }),
});

const routineRunEndedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: z.strictObject({
    runId: z.uuid(),
    outerRunId: outerRunIdSchema,
    routineName: routineNameSchema,
    outcome: z.enum(['complete', 'incomplete']),
    doneStepCount: doneStepCountSchema,
  }),
});

const taskEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('task') });

const taskRunStartedEventSchema = taskEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid() }),
});

const taskRunEndedEventSchema = taskEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: z.strictObject({
    runId: z.uuid(),
    outcome: z.enum(['complete', 'incomplete']),
    doneStepCount: doneStepCountSchema,
  }),
});

const blockEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('block') });

const blockRunChangesSchema = z.strictObject({ runId: z.uuid(), blockName: blockNameSchema });

const blockRunStartedEventSchema = blockEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: blockRunChangesSchema,
});

const blockRunRestartedEventSchema = blockEventFieldsSchema.extend({
  eventType: z.literal('runRestarted'),
  changes: blockRunChangesSchema,
});

const blockRunEndedEventSchema = blockEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: blockRunChangesSchema,
});

const stepEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('step') });

const stepRunChangesSchema = z.strictObject({
  runId: z.uuid(),
  routineId: z.uuid().optional(),
  routineName: routineNameSchema.optional(),
  blockId: z.uuid().optional(),
  blockName: blockNameSchema.optional(),
  taskId: z.uuid(),
});

const stepRunStartedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid(), taskId: z.uuid() }),
});

const stepPausedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('paused'),
  changes: stepRunChangesSchema.extend({ lengthSeconds: pauseLengthSecondsSchema.nullable() }),
});

const stepResumedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('resumed'),
  changes: stepRunChangesSchema,
});

const stepExtendedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('extended'),
  changes: stepRunChangesSchema.extend({ addedSeconds: addedSecondsSchema }),
});

const stepRunEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('run'),
  changes: stepRunChangesSchema
    .extend({ ...stepRunDetailsSchema.shape, outerRunId: outerRunIdSchema })
    .refine(hasTimeUnlessSkipped),
});

export function hasTimeUnlessSkipped({
  realSeconds,
  outcome,
}: z.infer<typeof stepRunResultSchema>): boolean {
  const isSkipped = outcome === 'skipped';
  return isSkipped === (realSeconds === 0);
}

export const newRunEventSchemas = [
  routineRunStartedEventSchema,
  routineRunEndedEventSchema,
  taskRunStartedEventSchema,
  taskRunEndedEventSchema,
  blockRunStartedEventSchema,
  blockRunRestartedEventSchema,
  blockRunEndedEventSchema,
  stepRunStartedEventSchema,
  stepPausedEventSchema,
  stepResumedEventSchema,
  stepExtendedEventSchema,
  stepRunEventSchema,
] as const;

export const runEventSchemas = [
  routineRunStartedEventSchema.extend({ id: z.uuid() }),
  routineRunEndedEventSchema.extend({ id: z.uuid() }),
  taskRunStartedEventSchema.extend({ id: z.uuid() }),
  taskRunEndedEventSchema.extend({ id: z.uuid() }),
  blockRunStartedEventSchema.extend({ id: z.uuid() }),
  blockRunRestartedEventSchema.extend({ id: z.uuid() }),
  blockRunEndedEventSchema.extend({ id: z.uuid() }),
  stepRunStartedEventSchema.extend({ id: z.uuid() }),
  stepPausedEventSchema.extend({ id: z.uuid() }),
  stepResumedEventSchema.extend({ id: z.uuid() }),
  stepExtendedEventSchema.extend({ id: z.uuid() }),
  stepRunEventSchema.extend({ id: z.uuid() }),
] as const;

export type RunEvent = z.infer<(typeof newRunEventSchemas)[number]>;

export type StepRunPlace = z.infer<typeof stepRunPlaceSchema>;

export type StepRunEvent = z.infer<typeof stepRunEventSchema>;
