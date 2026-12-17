import { z } from 'zod';

const runEventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemId: z.uuid(),
});

const routineNameValueSchema = z.string().min(1);

const routineEventFieldsSchema = runEventFieldsSchema.extend({ itemType: z.literal('routine') });

export const routineRunStartedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runStarted'),
  changes: z.strictObject({ runId: z.uuid(), routineName: routineNameValueSchema }),
});

export const routineRunEndedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runEnded'),
  changes: z.strictObject({
    runId: z.uuid(),
    routineName: routineNameValueSchema,
    outcome: z.literal('complete'),
  }),
});

export const stepRunEventSchema = runEventFieldsSchema.extend({
  itemType: z.literal('step'),
  eventType: z.literal('run'),
  changes: z.strictObject({
    runId: z.uuid(),
    routineId: z.uuid(),
    routineName: routineNameValueSchema,
    taskId: z.uuid(),
    estimateSeconds: z.int().positive(),
    realSeconds: z.int().positive(),
    outcome: z.literal('done'),
  }),
});

export type RunEvent =
  | z.infer<typeof routineRunStartedEventSchema>
  | z.infer<typeof routineRunEndedEventSchema>
  | z.infer<typeof stepRunEventSchema>;

export type StepRunEvent = z.infer<typeof stepRunEventSchema>;
