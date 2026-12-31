import { z } from 'zod';

import { type InnerRunRecord, routineRunFieldsSchema } from './run-record.domain';

export const innerRunSchema = z.strictObject({
  run: routineRunFieldsSchema,
  earlierStepRunCount: z.int().nonnegative(),
  isInBlock: z.boolean().optional(),
});

export type InnerRun = z.infer<typeof innerRunSchema>;

export interface CompletedInnerRun {
  runId: string;
  completedAt: number;
}

export interface InnerRunContents {
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
  completedInnerRuns: CompletedInnerRun[];
}

export interface RunIdsInterface {
  createId(): string;
}
