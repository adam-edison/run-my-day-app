import type {
  CheckResult,
  ConnectionContext,
  ConnectionState,
  OfflineCause,
} from './connection.domain';

const causeOrder: OfflineCause[] = ['networkLost', 'serverNotAnswering', 'serverProblem'];

const offlineReasons: Record<OfflineCause, string> = {
  networkLost: 'This device lost the network connection.',
  serverNotAnswering: 'The server is not answering.',
  serverProblem: 'The server reported a problem.',
};

export function toOfflineReason(cause: OfflineCause): string {
  return offlineReasons[cause];
}

export function toCheckCauses(result: CheckResult, isNetworkLost: boolean): OfflineCause[] {
  if (result === 'running') {
    return [];
  }

  if (result === 'problem') {
    return ['serverProblem'];
  }

  return isNetworkLost ? ['networkLost'] : ['serverNotAnswering'];
}

export function toSeenCauses(context: ConnectionContext): OfflineCause[] {
  return [...new Set([...context.seenCauses, ...toOfflineCauses(context)])];
}

export function hasServerCause(context: ConnectionContext): boolean {
  return (context.checkCauses ?? []).some(cause => cause !== 'networkLost');
}

export function toConnectionState(context: ConnectionContext): ConnectionState {
  const offlineCauses = toOfflineCauses(context);
  const hasUnseenCause = offlineCauses.some(cause => !context.seenCauses.includes(cause));

  if (offlineCauses.length > 0) {
    return { status: 'offline', offlineCauses, hasUnseenCause };
  }

  const isConnected = context.checkCauses !== null && context.isMinimumTimeOver;
  return { status: isConnected ? 'online' : 'connecting', offlineCauses, hasUnseenCause };
}

export function isSameConnectionState(first: ConnectionState, second: ConnectionState): boolean {
  return (
    first.status === second.status &&
    first.hasUnseenCause === second.hasUnseenCause &&
    first.offlineCauses.join() === second.offlineCauses.join()
  );
}

function toOfflineCauses(context: ConnectionContext): OfflineCause[] {
  const networkCauses: OfflineCause[] = context.isNetworkLost ? ['networkLost'] : [];
  const causes = [...networkCauses, ...(context.checkCauses ?? [])];
  return causeOrder.filter(cause => causes.includes(cause));
}
