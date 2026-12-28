import { z } from 'zod';

import {
  addedSecondsSchema,
  hasTimeUnlessSkipped,
  pauseLengthSecondsSchema,
  type StepRunEvent,
  stepRunResultSchema,
} from '../activity-log/run-event.domain';
import { blockNameSchema } from '../block/block.domain';
import { routineNameSchema } from '../routine/routine.domain';

const stepRunRecordSchema = stepRunResultSchema
  .extend({ taskId: z.uuid(), stepId: z.uuid(), startedAt: z.iso.datetime() })
  .refine(hasTimeUnlessSkipped);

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

const runChangesShape = {
  endedAt: z.iso.datetime(),
  stepRuns: z.array(stepRunRecordSchema),
  pauseChanges: z.array(pauseChangeSchema).default([]),
  extensions: z.array(stepExtensionSchema).default([]),
};

const routineOfRunShape = {
  runId: z.uuid(),
  routineId: z.uuid(),
  routineName: routineNameSchema,
};

const blockOfRunShape = { runId: z.uuid(), blockId: z.uuid(), blockName: blockNameSchema };

const routineRunStartRecordSchema = z.strictObject({
  ...routineOfRunShape,
  startedAt: z.iso.datetime(),
});

const blockRunStartRecordSchema = z.strictObject({
  ...blockOfRunShape,
  startedAt: z.iso.datetime(),
  isRestart: z.boolean(),
});

const routineRunEndRecordSchema = z.strictObject({
  ...routineOfRunShape,
  ...runChangesShape,
  outcome: z.enum(['complete', 'incomplete']),
  block: z.strictObject({ id: z.uuid(), name: blockNameSchema }).optional(),
});

const blockRunEndRecordSchema = z.strictObject({ ...blockOfRunShape, ...runChangesShape });

export const runStartRecordSchema = z.union([
  routineRunStartRecordSchema,
  blockRunStartRecordSchema,
]);

export const runEndRecordSchema = z.union([routineRunEndRecordSchema, blockRunEndRecordSchema]);

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type PauseChange = z.infer<typeof pauseChangeSchema>;

export type StepExtension = z.infer<typeof stepExtensionSchema>;

export type RunStartRecord = z.infer<typeof routineRunStartRecordSchema>;

export type RunEndRecord = z.infer<typeof routineRunEndRecordSchema>;

export type LoggedRunStart = z.infer<typeof runStartRecordSchema>;

export type LoggedRunEnd = z.infer<typeof runEndRecordSchema>;

export type StepRunOwner = Pick<
  StepRunEvent['changes'],
  'runId' | 'routineId' | 'routineName' | 'blockId' | 'blockName'
>;

export interface RunLogApiInterface {
  recordRunStart(record: RunStartRecord): Promise<void>;
  recordRunEnd(record: RunEndRecord): Promise<void>;
}
