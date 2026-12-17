import { z } from 'zod';

const routineNameSchema = z.string().min(1);

export const stepRunRecordSchema = z.strictObject({
  taskId: z.uuid(),
  stepId: z.uuid(),
  startedAt: z.iso.datetime(),
  estimateSeconds: z.int().positive(),
  realSeconds: z.int().positive(),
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
  stepRuns: z.array(stepRunRecordSchema),
});

export type StepRunRecord = z.infer<typeof stepRunRecordSchema>;

export type RunStartRecord = z.infer<typeof runStartRecordSchema>;

export type RunEndRecord = z.infer<typeof runEndRecordSchema>;

export interface RunLogApiInterface {
  recordRunStart(record: RunStartRecord, signal: AbortSignal): Promise<void>;
  recordRunEnd(record: RunEndRecord, signal: AbortSignal): Promise<void>;
}
