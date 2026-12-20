export type OfflineCause = 'networkLost' | 'serverNotAnswering' | 'serverProblem';

export type CheckResult = 'running' | 'unreachable' | 'problem';

export type ConnectionStatus = 'connecting' | 'online' | 'offline';

export interface ConnectionState {
  status: ConnectionStatus;
  offlineCauses: OfflineCause[];
  hasUnseenCause: boolean;
}

export interface ConnectionContext {
  isNetworkLost: boolean;
  checkCauses: OfflineCause[] | null;
  seenCauses: OfflineCause[];
  isMinimumTimeOver: boolean;
}

type ConnectionEvent =
  | { type: 'started'; isNetworkLost: boolean }
  | { type: 'stopped' }
  | { type: 'networkLost' }
  | { type: 'networkFound' }
  | { type: 'checkRequested' }
  | { type: 'causesSeen' };

export interface ConnectionMachineTypes {
  context: ConnectionContext;
  events: ConnectionEvent;
}

export interface ConnectionPieceInput {
  context: ConnectionContext;
  event: ConnectionEvent;
}

export const initialConnectionContext: ConnectionContext = {
  isNetworkLost: false,
  checkCauses: null,
  seenCauses: [],
  isMinimumTimeOver: false,
};

export const HEALTH_CHECK_TIMEOUT_MILLISECONDS = 5_000;

export const HEALTH_CHECK_INTERVAL_MILLISECONDS = 30_000;

export const SERVER_RECHECK_MILLISECONDS = 5_000;

export const MINIMUM_CONNECTING_MILLISECONDS = 1_000;
