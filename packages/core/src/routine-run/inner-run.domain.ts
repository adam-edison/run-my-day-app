import type { InnerRunRecord, RoutineRunFields } from './run-record.domain';

export interface InnerRun {
  run: RoutineRunFields;
  earlierStepRunCount: number;
}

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
