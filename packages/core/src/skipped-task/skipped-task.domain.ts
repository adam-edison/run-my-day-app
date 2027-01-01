import { z } from 'zod';

import { stopReasonSchema } from '../activity-log/run-event.domain';
import type { PlacedStep, StepRunRecord } from '../routine-run/run-record.domain';

const momentSchema = z.iso.datetime();

const taskSkipSchema = z.strictObject({
  reason: z.enum(['skipped', ...stopReasonSchema.options]),
  skippedAt: momentSchema,
});

const lastTaskRunSchema = z.strictObject({
  taskId: z.uuid(),
  runId: z.string(),
  playedAt: momentSchema,
  skip: taskSkipSchema.nullable(),
});

export const lastTaskRunListSchema = z.array(lastTaskRunSchema);

export type TaskSkip = z.infer<typeof taskSkipSchema>;

export type SkipReason = TaskSkip['reason'];

export type LastTaskRun = z.infer<typeof lastTaskRunSchema>;

export interface SkippedTask extends TaskSkip, Pick<LastTaskRun, 'taskId'> {}

export interface SkippedTaskApiInterface {
  listSkippedTasks(signal: AbortSignal): Promise<SkippedTask[]>;
}

export interface StepPlay extends PlacedStep, Pick<LastTaskRun, 'taskId' | 'runId'> {
  playedAt: number;
  reason: SkipReason | null;
}

export interface RecordedSteps {
  runId: string;
  outerRunId?: string;
  stepRuns: StepRunRecord[];
}
