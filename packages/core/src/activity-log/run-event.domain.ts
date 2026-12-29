import { z } from 'zod';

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

const runEventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemId: z.uuid(),
});

const routineEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('routine') });

export const routineRunStartedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid(), routineName: routineNameSchema }),
});

export const routineRunEndedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: z.strictObject({
    runId: z.uuid(),
    routineName: routineNameSchema,
    outcome: z.enum(['complete', 'incomplete']),
    doneStepCount: doneStepCountSchema,
  }),
});

const taskEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('task') });

export const taskRunStartedEventSchema = taskEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid() }),
});

export const taskRunEndedEventSchema = taskEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: z.strictObject({
    runId: z.uuid(),
    outcome: z.enum(['complete', 'incomplete']),
    doneStepCount: doneStepCountSchema,
  }),
});

const stepEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('step') });

const stepRunChangesSchema = z.strictObject({
  runId: z.uuid(),
  routineId: z.uuid().optional(),
  routineName: routineNameSchema.optional(),
  taskId: z.uuid(),
});

export const stepRunStartedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid(), taskId: z.uuid() }),
});

export const stepPausedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('paused'),
  changes: stepRunChangesSchema.extend({ lengthSeconds: pauseLengthSecondsSchema.nullable() }),
});

export const stepResumedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('resumed'),
  changes: stepRunChangesSchema,
});

export const stepExtendedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('extended'),
  changes: stepRunChangesSchema.extend({ addedSeconds: addedSecondsSchema }),
});

export const stepRunEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('run'),
  changes: stepRunChangesSchema.extend(stepRunResultSchema.shape).refine(hasTimeUnlessSkipped),
});

export function hasTimeUnlessSkipped({
  realSeconds,
  outcome,
}: z.infer<typeof stepRunResultSchema>): boolean {
  const isSkipped = outcome === 'skipped';
  return isSkipped === (realSeconds === 0);
}

export type RunEvent =
  | z.infer<typeof routineRunStartedEventSchema>
  | z.infer<typeof routineRunEndedEventSchema>
  | z.infer<typeof taskRunStartedEventSchema>
  | z.infer<typeof taskRunEndedEventSchema>
  | z.infer<typeof stepRunStartedEventSchema>
  | z.infer<typeof stepPausedEventSchema>
  | z.infer<typeof stepResumedEventSchema>
  | z.infer<typeof stepExtendedEventSchema>
  | z.infer<typeof stepRunEventSchema>;

export type StepRunEvent = z.infer<typeof stepRunEventSchema>;
