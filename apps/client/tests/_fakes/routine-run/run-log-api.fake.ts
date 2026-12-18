import type { RunLogApiInterface } from '@run-my-day/core/routine-run';

export class RunLogApiFake implements RunLogApiInterface {
  async recordRunStart(): Promise<void> {
    return;
  }

  async recordRunEnd(): Promise<void> {
    return;
  }
}
