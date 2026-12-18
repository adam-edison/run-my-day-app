import { z } from 'zod';

import { routineNameSchema } from '../routine/routine.domain';
import { stepEstimateSecondsSchema, timeSpentSecondsSchema } from '../task/step-limits.domain';

const stepRunRecordSchema = z.strictObject({
  taskId: z.uuid(),
  stepId: z.uuid(),
  startedAt: z.iso.datetime(),
  estimateSeconds: stepEstimateSecondsSchema,
  realSeconds: timeSpentSecondsSchema.unwrap(),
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
  completedSteps: z.int().min(0).optional(),
  outcome: z.enum(['complete', 'incomplete']).optional(),
  stepRuns: z.array(stepRunRecordSchema),
});

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type RunStartRecord = z.infer<typeof runStartRecordSchema>;

export type RunEndRecord = z.infer<typeof runEndRecordSchema>;

export interface RunLogApiInterface {
  recordRunStart(record: RunStartRecord): Promise<void>;
  recordRunEnd(record: RunEndRecord): Promise<void>;
}
