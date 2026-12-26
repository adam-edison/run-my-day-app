import { z } from 'zod';

import { addedSecondsSchema, pauseLengthSecondsSchema } from '../activity-log/run-event.domain';
import { routineNameSchema } from '../routine/routine.domain';
import { stepEstimateSecondsSchema, timeSpentSecondsSchema } from '../task/step-limits.domain';

const stepRunRecordSchema = z.strictObject({
  taskId: z.uuid(),
  stepId: z.uuid(),
  startedAt: z.iso.datetime(),
  estimateSeconds: stepEstimateSecondsSchema,
  realSeconds: timeSpentSecondsSchema.unwrap(),
  outcome: z.enum(['done', 'interrupted']),
});

const stepChangeFieldsSchema = z.strictObject({
  taskId: z.uuid(),
  stepId: z.uuid(),
  occurredAt: z.iso.datetime(),
});

const pauseChangeSchema = z.discriminatedUnion('type', [
  stepChangeFieldsSchema.extend({
    type: z.literal('paused'),
    lengthSeconds: pauseLengthSecondsSchema.nullable(),
  }),
  stepChangeFieldsSchema.extend({ type: z.literal('resumed') }),
]);

const stepExtensionSchema = stepChangeFieldsSchema.extend({ addedSeconds: addedSecondsSchema });

export const runStartRecordSchema = z.strictObject({
  runId: z.uuid(),
  routineId: z.uuid(),
  routineName: routineNameSchema,
  startedAt: z.iso.datetime(),
});

export const runEndRecordSchema = z.strictObject({
  runId: z.uuid(),
  routineId: z.uuid(),
  routineName: routineNameSchema,
  endedAt: z.iso.datetime(),
  outcome: z.enum(['complete', 'incomplete']),
  stepRuns: z.array(stepRunRecordSchema),
  pauseChanges: z.array(pauseChangeSchema).default([]),
  extensions: z.array(stepExtensionSchema).default([]),
});

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type PauseChange = z.infer<typeof pauseChangeSchema>;

export type StepExtension = z.infer<typeof stepExtensionSchema>;

export type RunStartRecord = z.infer<typeof runStartRecordSchema>;

export type RunEndRecord = z.infer<typeof runEndRecordSchema>;

export interface RunLogApiInterface {
  recordRunStart(record: RunStartRecord): Promise<void>;
  recordRunEnd(record: RunEndRecord): Promise<void>;
}
