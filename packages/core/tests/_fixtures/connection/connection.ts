import { onTestFinished } from 'vitest';
import { createActor } from 'xstate';

import {
  createConnectionMachine,
  type ConnectionState,
  toConnectionState,
} from '../../../src/connection/connection';
import type { HealthApiInterface, HealthCheckResult } from '../../../src/health/health';

export type Answer = HealthCheckResult | 'noAnswer' | 'failure';

export class HealthApiStub implements HealthApiInterface {
  readonly signals: AbortSignal[] = [];
  private answer: Answer;

  constructor(answer: Answer) {
    this.answer = answer;
  }

  answerWith(answer: Answer): void {
    this.answer = answer;
  }

  checkHealth(signal: AbortSignal): Promise<HealthCheckResult> {
    this.signals.push(signal);

    if (this.answer === 'noAnswer') {
      return new Promise(() => undefined);
    }

    if (this.answer === 'failure') {
      return Promise.reject(new Error('Malformed health report'));
    }

    return Promise.resolve(this.answer);
  }
}

export function startConnection(healthApi: HealthApiStub, isNetworkLost = false) {
  const actor = createActor(createConnectionMachine(healthApi));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  actor.send({ type: 'started', isNetworkLost });
  return actor;
}

export function readState(actor: ReturnType<typeof startConnection>): ConnectionState {
  return toConnectionState(actor.getSnapshot().context);
}
