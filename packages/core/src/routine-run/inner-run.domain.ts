import type { InnerRunRecord, RunStartRecord } from './run-record.domain';

export interface InnerRun {
  run: Omit<RunStartRecord, 'startedAt'>;
  earlierStepRunCount: number;
}

export interface InnerRunContents {
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
}

export interface RunIdsInterface {
  createId(): string;
}
