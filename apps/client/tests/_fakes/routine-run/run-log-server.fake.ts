import type { LoggedRunEnd, LoggedRunStart } from '@run-my-day/core/routine-run';

import type {
  RunLogServerInterface,
  RunRecordResult,
} from '../../../src/routine-run/run-log.domain';

export class RunLogServerFake implements RunLogServerInterface {
  readonly starts: LoggedRunStart[] = [];
  readonly ends: LoggedRunEnd[] = [];

  async recordRunStart(record: LoggedRunStart): Promise<RunRecordResult> {
    this.starts.push(record);
    return { type: 'recorded' };
  }

  async recordRunEnd(record: LoggedRunEnd): Promise<RunRecordResult> {
    this.ends.push(record);
    return { type: 'recorded' };
  }
}
