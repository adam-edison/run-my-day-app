import type { LoggedRunEnd, LoggedRunStart } from '@run-my-day/core/routine-run';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RunLogApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type RunRecordRejection = 'invalidRecord' | 'unauthorized' | 'forbidden';

export type RunRecordResult =
  { type: 'recorded' } | { type: 'rejected'; rejection: RunRecordRejection };

export interface RunLogServerInterface {
  recordRunStart(record: LoggedRunStart, signal: AbortSignal): Promise<RunRecordResult>;
  recordRunEnd(record: LoggedRunEnd, signal: AbortSignal): Promise<RunRecordResult>;
}
