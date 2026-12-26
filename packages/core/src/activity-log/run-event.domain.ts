import { z } from 'zod';

import { routineNameSchema } from '../routine/routine.domain';
import { maxTimeSpentSeconds, stepEstimateSecondsSchema } from '../task/step-limits.domain';

export const pauseLengthSecondsSchema = z.int().positive();

export const addedSecondsSchema = z.int().positive();

export const realSecondsSchema = z.int().nonnegative().max(maxTimeSpentSeconds);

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
  }),
});

const stepEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('step') });

const stepRunChangesSchema = z.strictObject({
  runId: z.uuid(),
  routineId: z.uuid(),
  routineName: routineNameSchema,
  taskId: z.uuid(),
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
  changes: stepRunChangesSchema.extend({
    estimateSeconds: stepEstimateSecondsSchema,
    realSeconds: realSecondsSchema,
    outcome: z.enum(['done', 'skipped', 'interrupted']),
  }),
});

export type RunEvent =
  | z.infer<typeof routineRunStartedEventSchema>
  | z.infer<typeof routineRunEndedEventSchema>
  | z.infer<typeof stepPausedEventSchema>
  | z.infer<typeof stepResumedEventSchema>
  | z.infer<typeof stepExtendedEventSchema>
  | z.infer<typeof stepRunEventSchema>;

export type StepRunEvent = z.infer<typeof stepRunEventSchema>;
