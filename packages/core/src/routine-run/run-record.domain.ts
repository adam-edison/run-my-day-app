import { z } from 'zod';

import {
  addedSecondsSchema,
  doneStepCountSchema,
  hasTimeUnlessSkipped,
  outerRunIdSchema,
  pauseLengthSecondsSchema,
  stepRunDetailsSchema,
  type StepRunEvent,
} from '../activity-log/run-event.domain';
import { blockNameSchema } from '../block/block.domain';
import { routineNameSchema } from '../routine/routine.domain';

export const stepRunRecordSchema = stepRunDetailsSchema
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
  outerRunId: outerRunIdSchema,
  routineId: z.uuid(),
  routineName: routineNameSchema,
});

const taskRunFieldsSchema = z.strictObject({ runId: z.uuid(), taskId: z.uuid() });

const stepRunFieldsSchema = taskRunFieldsSchema.extend({ stepId: z.uuid() });

const blockRunFieldsSchema = z.strictObject({
  runId: z.uuid(),
  blockId: z.uuid(),
  blockName: blockNameSchema,
});

const runStartShape = { startedAt: z.iso.datetime() };

const runChangesShape = {
  endedAt: z.iso.datetime(),
  stepRuns: z.array(stepRunRecordSchema),
  pauseChanges: z.array(pauseChangeSchema).default([]),
  extensions: z.array(stepExtensionSchema).default([]),
};

const runEndShape = {
  ...runChangesShape,
  outcome: z.enum(['complete', 'incomplete']),
  doneStepCount: doneStepCountSchema,
};

const ownRunStartRecordSchema = z.union([
  routineRunFieldsSchema.extend(runStartShape),
  taskRunFieldsSchema.extend(runStartShape),
  stepRunFieldsSchema.extend(runStartShape),
]);

const ownRunEndRecordSchema = z.union([
  routineRunFieldsSchema.extend({
    ...runEndShape,
    block: z.strictObject({ id: z.uuid(), name: blockNameSchema }).optional(),
  }),
  taskRunFieldsSchema.extend(runEndShape),
  stepRunFieldsSchema.extend(runEndShape),
]);

const blockRunStartRecordSchema = blockRunFieldsSchema.extend({
  ...runStartShape,
  isRestart: z.boolean(),
});

const blockRunEndRecordSchema = blockRunFieldsSchema.extend(runChangesShape);

export const runStartRecordSchema = z.union([ownRunStartRecordSchema, blockRunStartRecordSchema]);

export const runEndRecordSchema = z.union([ownRunEndRecordSchema, blockRunEndRecordSchema]);

export const innerRunRecordSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('started'), record: ownRunStartRecordSchema }),
  z.strictObject({ type: z.literal('ended'), record: ownRunEndRecordSchema }),
]);

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type PauseChange = z.infer<typeof pauseChangeSchema>;

export type StepExtension = z.infer<typeof stepExtensionSchema>;

type RoutineRunFields = z.infer<typeof routineRunFieldsSchema>;

export type RunFields =
  RoutineRunFields | z.infer<typeof taskRunFieldsSchema> | z.infer<typeof stepRunFieldsSchema>;

export type RunStartRecord = z.infer<typeof ownRunStartRecordSchema>;

export type RunEndRecord = z.infer<typeof ownRunEndRecordSchema>;

export type LoggedRunStart = z.infer<typeof runStartRecordSchema>;

export type LoggedRunEnd = z.infer<typeof runEndRecordSchema>;

export type StepRunOwner = Pick<
  StepRunEvent['changes'],
  'runId' | 'outerRunId' | 'routineId' | 'routineName' | 'blockId' | 'blockName'
>;

export type InnerRunRecord = z.infer<typeof innerRunRecordSchema>;

export interface RunLogApiInterface {
  recordRunStart(record: LoggedRunStart): Promise<void>;
  recordRunEnd(record: LoggedRunEnd): Promise<void>;
}

export interface PlacedStep extends Pick<StepRunRecord, 'stepId'> {
  place: Pick<StepRunRecord['place'], 'loopNumber'> & { groups: { roundNumber: number }[] };
}
