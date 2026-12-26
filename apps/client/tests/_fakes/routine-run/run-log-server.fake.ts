import type { RunEndRecord, RunStartRecord } from '@run-my-day/core/routine-run';

import type {
  RunLogServerInterface,
  RunRecordResult,
} from '../../../src/routine-run/run-log.domain';

export class RunLogServerFake implements RunLogServerInterface {
  readonly starts: RunStartRecord[] = [];
  readonly ends: RunEndRecord[] = [];

  async recordRunStart(record: RunStartRecord): Promise<RunRecordResult> {
    this.starts.push(record);
    return { type: 'recorded' };
  }

  async recordRunEnd(record: RunEndRecord): Promise<RunRecordResult> {
    this.ends.push(record);
    return { type: 'recorded' };
  }
}
