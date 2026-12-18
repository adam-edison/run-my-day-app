import { assertEvent, assign, fromPromise, setup } from 'xstate';

import type { HealthApiInterface } from '../health/health.domain';
import {
  type CheckResult,
  type ConnectionContext,
  type ConnectionMachineTypes,
  type ConnectionPieceInput,
  HEALTH_CHECK_INTERVAL_MILLISECONDS,
  HEALTH_CHECK_TIMEOUT_MILLISECONDS,
  initialConnectionContext,
  MINIMUM_CONNECTING_MILLISECONDS,
  SERVER_RECHECK_MILLISECONDS,
} from './connection.domain';
import { hasServerCause, toCheckCauses, toSeenCauses } from './offline-causes.helpers';

export function createConnectionMachine(healthApi: HealthApiInterface) {
  return setup({
    types: {} as ConnectionMachineTypes,
    actors: {
      checkHealth: fromPromise<CheckResult>(({ signal }) => readCheckResult(healthApi, signal)),
    },
    actions: {
      resetContext: assign(() => initialConnectionContext),
      recordStart: assign(toStartContents),
      recordNetworkLost: assign({ isNetworkLost: true }),
      recordNetworkFound: assign({ isNetworkLost: false }),
      recordNoAnswer: assign(({ context }) => toCheckContents(context, 'unreachable')),
      recordSeenCauses: assign(({ context }) => ({ seenCauses: toSeenCauses(context) })),
      recordMinimumTimeOver: assign({ isMinimumTimeOver: true }),
    },
    delays: {
      minimumConnectingTime: MINIMUM_CONNECTING_MILLISECONDS,
      healthCheckTimeout: HEALTH_CHECK_TIMEOUT_MILLISECONDS,
      healthCheckInterval: ({ context }) =>
        hasServerCause(context) ? SERVER_RECHECK_MILLISECONDS : HEALTH_CHECK_INTERVAL_MILLISECONDS,
    },
  }).createMachine({
    id: 'connection',
    context: initialConnectionContext,
    initial: 'stopped',
    states: {
      stopped: {
        entry: 'resetContext',
        on: { started: { target: 'running', actions: 'recordStart' } },
      },
      running: {
        type: 'parallel',
        on: {
          stopped: 'stopped',
          networkLost: { actions: 'recordNetworkLost' },
          causesSeen: { actions: 'recordSeenCauses' },
        },
        states: {
          minimumTime: {
            initial: 'waiting',
            states: {
              waiting: {
                after: {
                  minimumConnectingTime: { target: 'over', actions: 'recordMinimumTimeOver' },
                },
              },
              over: {},
            },
          },
          health: {
            initial: 'checking',
            states: {
              checking: {
                invoke: {
                  src: 'checkHealth',
                  onDone: {
                    target: 'resting',
                    actions: assign(({ context, event }) => toCheckContents(context, event.output)),
                  },
                },
                after: { healthCheckTimeout: { target: 'resting', actions: 'recordNoAnswer' } },
                on: {
                  networkFound: {
                    target: 'checking',
                    reenter: true,
                    actions: 'recordNetworkFound',
                  },
                },
              },
              resting: {
                after: { healthCheckInterval: 'checking' },
                on: {
                  checkRequested: 'checking',
                  networkFound: { target: 'checking', actions: 'recordNetworkFound' },
                },
              },
            },
          },
        },
      },
    },
  });
}

function toStartContents({ event }: ConnectionPieceInput) {
  assertEvent(event, 'started');
  return { isNetworkLost: event.isNetworkLost };
}

async function readCheckResult(
  healthApi: HealthApiInterface,
  signal: AbortSignal
): Promise<CheckResult> {
  try {
    const result = await healthApi.checkHealth(signal);
    return result.type;
  } catch {
    return 'problem';
  }
}

function toCheckContents(context: ConnectionContext, result: CheckResult) {
  return { checkCauses: toCheckCauses(result, context.isNetworkLost) };
}
