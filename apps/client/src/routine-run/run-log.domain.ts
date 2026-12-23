import type { RunEndRecord, RunStartRecord } from '@run-my-day/core/routine-run';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RunLogApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type RunRecordRejection = 'invalidRecord' | 'unauthorized' | 'forbidden';

export type RunRecordResult =
  { type: 'recorded' } | { type: 'rejected'; rejection: RunRecordRejection };

export interface RunLogServerInterface {
  recordRunStart(record: RunStartRecord, signal: AbortSignal): Promise<RunRecordResult>;
  recordRunEnd(record: RunEndRecord, signal: AbortSignal): Promise<RunRecordResult>;
}
