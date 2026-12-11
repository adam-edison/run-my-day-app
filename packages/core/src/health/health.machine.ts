import { assign, fromPromise, setup } from 'xstate';

import {
  type HealthApiInterface,
  type HealthCheckResult,
  type HealthContents,
  type HealthMachineTypes,
  initialHealthContents,
} from './health.domain';

const healthMachine = setup({
  types: {} as HealthMachineTypes,
  actors: {
    checkHealth: fromPromise<HealthCheckResult>(missingImplementation),
  },
}).createMachine({
  context: initialHealthContents,
  initial: 'checking',
  states: {
    checking: {
      invoke: {
        id: 'checkHealth',
        src: 'checkHealth',
        onDone: [
          {
            guard: ({ event }) => event.output.kind === 'running',
            target: 'running',
            actions: assign(({ event }) => toVersionContents(event.output)),
          },
          { target: 'unreachable' },
        ],
        onError: {
          target: 'failed',
          actions: assign({ error: ({ event }) => event.error }),
        },
      },
    },
    running: {},
    unreachable: {},
    failed: {},
  },
});

export function createHealthMachine(healthApi: HealthApiInterface) {
  return healthMachine.provide({
    actors: {
      checkHealth: fromPromise(({ signal }) => healthApi.checkHealth(signal)),
    },
  });
}

function toVersionContents(result: HealthCheckResult): Partial<HealthContents> {
  if (result.kind === 'running') {
    return { version: result.version };
  }

  return {};
}

function missingImplementation(): never {
  throw new Error('Provide the health actor before starting the machine.');
}
