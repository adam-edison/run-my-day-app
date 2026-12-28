import { z } from 'zod';

import {
  addedSecondsSchema,
  doneStepCountSchema,
  hasTimeUnlessSkipped,
  pauseLengthSecondsSchema,
  stepRunResultSchema,
} from '../activity-log/run-event.domain';
import { routineNameSchema } from '../routine/routine.domain';

export const stepRunRecordSchema = stepRunResultSchema
  .extend({
    taskId: z.uuid(),
    stepId: z.uuid(),
    startedAt: z.iso.datetime(),
  })
  .refine(hasTimeUnlessSkipped);

const stepChangeFieldsSchema = z.strictObject({
  taskId: z.uuid(),
  stepId: z.uuid(),
  occurredAt: z.iso.datetime(),
});

export const pauseChangeSchema = z.discriminatedUnion('type', [
  stepChangeFieldsSchema.extend({
    type: z.literal('paused'),
    lengthSeconds: pauseLengthSecondsSchema.nullable(),
  }),
  stepChangeFieldsSchema.extend({ type: z.literal('resumed') }),
]);

export const stepExtensionSchema = stepChangeFieldsSchema.extend({
  addedSeconds: addedSecondsSchema,
});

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
  doneStepCount: doneStepCountSchema,
  stepRuns: z.array(stepRunRecordSchema),
  pauseChanges: z.array(pauseChangeSchema).default([]),
  extensions: z.array(stepExtensionSchema).default([]),
});

export const innerRunRecordSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('started'), record: runStartRecordSchema }),
  z.strictObject({ type: z.literal('ended'), record: runEndRecordSchema }),
]);

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type PauseChange = z.infer<typeof pauseChangeSchema>;

export type StepExtension = z.infer<typeof stepExtensionSchema>;

export type RunStartRecord = z.infer<typeof runStartRecordSchema>;

export type RunEndRecord = z.infer<typeof runEndRecordSchema>;

export type InnerRunRecord = z.infer<typeof innerRunRecordSchema>;

export interface RunLogApiInterface {
  recordRunStart(record: RunStartRecord): Promise<void>;
  recordRunEnd(record: RunEndRecord): Promise<void>;
}
