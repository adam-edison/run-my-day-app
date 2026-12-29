import type { InnerRunRecord, RoutineRunFields } from './run-record.domain';

export interface InnerRun {
  run: RoutineRunFields;
  earlierStepRunCount: number;
  isInBlock?: boolean;
}

export interface InnerRunContents {
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
}

export interface RunIdsInterface {
  createId(): string;
}
