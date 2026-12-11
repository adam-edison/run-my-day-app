import { assertEvent, assign, fromCallback, setup } from 'xstate';

import {
  type HealthApiInterface,
  type HealthCheckResult,
  type HealthEvent,
  type HealthMachineTypes,
  type HealthPieceInput,
  initialHealthContents,
} from './health.domain';

export function createHealthMachine(healthApi: HealthApiInterface) {
  return setup({
    types: {} as HealthMachineTypes,
    actors: { checkHealth: createHealthRequest(healthApi) },
    actions: {
      recordVersion: assign(toVersionContents),
      recordError: assign(toErrorContents),
    },
  }).createMachine({
    context: initialHealthContents,
    initial: 'checking',
    states: {
      checking: {
        invoke: { src: 'checkHealth' },
        on: {
          serverRunning: { target: 'running', actions: 'recordVersion' },
          serverUnreachable: 'unreachable',
          checkFailed: { target: 'failed', actions: 'recordError' },
        },
      },
      running: {},
      unreachable: {},
      failed: {},
    },
  });
}

function toVersionContents({ event }: HealthPieceInput) {
  assertEvent(event, 'serverRunning');

  return { version: event.version };
}

function toErrorContents({ event }: HealthPieceInput) {
  assertEvent(event, 'checkFailed');

  return { error: event.error };
}

function createHealthRequest(healthApi: HealthApiInterface) {
  return fromCallback<HealthEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptHealthCheck(healthApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptHealthCheck(
  healthApi: HealthApiInterface,
  signal: AbortSignal
): Promise<HealthEvent> {
  try {
    const result = await healthApi.checkHealth(signal);
    const event = toHealthEvent(result);

    return event;
  } catch (error) {
    return { type: 'checkFailed', error };
  }
}

function toHealthEvent(result: HealthCheckResult): HealthEvent {
  if (result.type === 'running') {
    return { type: 'serverRunning', version: result.version };
  }

  return { type: 'serverUnreachable' };
}
