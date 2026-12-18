import { z } from 'zod';

import { routineNameSchema } from '../routine/routine.domain';
import { stepEstimateSecondsSchema, timeSpentSecondsSchema } from '../task/step-limits.domain';

const runEventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemId: z.uuid(),
});

const routineEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('routine') });

export const routineRunStartedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid(), routineName: routineNameSchema }),
});

const runEndedRecordSchema = z.strictObject({
  runId: z.uuid(),
  routineName: routineNameSchema,
  outcome: z.enum(['complete', 'incomplete']),
  completedSteps: z.int().min(0).optional(),
});

const runEndedOutcomeSchema = z.strictObject({
  outcome: z.strictObject({ old: z.null(), new: z.enum(['incomplete', 'complete']) }),
  completedSteps: z.strictObject({ old: z.null(), new: z.int().min(0) }),
});

export const routineRunEndedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: z.union([runEndedRecordSchema, runEndedOutcomeSchema]),
});

export const stepRunEventSchema = runEventFieldsSchema.extend({
  itemType: z.literal('step'),
  eventType: z.literal('run'),
  changes: z.strictObject({
    runId: z.uuid(),
    routineId: z.uuid(),
    routineName: routineNameSchema,
    taskId: z.uuid(),
    estimateSeconds: stepEstimateSecondsSchema,
    realSeconds: timeSpentSecondsSchema.unwrap(),
    outcome: z.enum(['done', 'interrupted']),
  }),
});

export type RunEvent =
  | z.infer<typeof routineRunStartedEventSchema>
  | z.infer<typeof routineRunEndedEventSchema>
  | z.infer<typeof stepRunEventSchema>;

export type StepRunEvent = z.infer<typeof stepRunEventSchema>;
