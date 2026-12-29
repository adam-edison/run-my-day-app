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

export const routineRunFieldsSchema = z.strictObject({
  runId: z.uuid(),
  routineId: z.uuid(),
  routineName: routineNameSchema,
});

const taskRunFieldsSchema = z.strictObject({ runId: z.uuid(), taskId: z.uuid() });

const stepRunFieldsSchema = taskRunFieldsSchema.extend({ stepId: z.uuid() });

const runStartShape = { startedAt: z.iso.datetime() };

const runEndShape = {
  endedAt: z.iso.datetime(),
  outcome: z.enum(['complete', 'incomplete']),
  doneStepCount: doneStepCountSchema,
  stepRuns: z.array(stepRunRecordSchema),
  pauseChanges: z.array(pauseChangeSchema).default([]),
  extensions: z.array(stepExtensionSchema).default([]),
};

export const runStartRecordSchema = z.union([
  routineRunFieldsSchema.extend(runStartShape),
  taskRunFieldsSchema.extend(runStartShape),
  stepRunFieldsSchema.extend(runStartShape),
]);

export const runEndRecordSchema = z.union([
  routineRunFieldsSchema.extend(runEndShape),
  taskRunFieldsSchema.extend(runEndShape),
  stepRunFieldsSchema.extend(runEndShape),
]);

export const innerRunRecordSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('started'), record: runStartRecordSchema }),
  z.strictObject({ type: z.literal('ended'), record: runEndRecordSchema }),
]);

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type PauseChange = z.infer<typeof pauseChangeSchema>;

export type StepExtension = z.infer<typeof stepExtensionSchema>;

export type RoutineRunFields = z.infer<typeof routineRunFieldsSchema>;

export type RunFields =
  RoutineRunFields | z.infer<typeof taskRunFieldsSchema> | z.infer<typeof stepRunFieldsSchema>;

export type RunStartRecord = z.infer<typeof runStartRecordSchema>;

export type RunEndRecord = z.infer<typeof runEndRecordSchema>;

export type InnerRunRecord = z.infer<typeof innerRunRecordSchema>;

export interface RunLogApiInterface {
  recordRunStart(record: RunStartRecord): Promise<void>;
  recordRunEnd(record: RunEndRecord): Promise<void>;
}

export interface StepEnd {
  outcome: StepRunRecord['outcome'];
  realSeconds: number;
  endedAt: number;
}
