import type { ActivityEvent } from '@run-my-day/core/activity-log';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';
import type { RunLogApiInterface } from '@run-my-day/core/routine-run';

export class HistoryApiFake implements HistoryApiInterface, RunLogApiInterface {
  private readonly events: ActivityEvent[];

  constructor(events: ActivityEvent[] = []) {
    this.events = events;
  }

  async listActivityLog(): Promise<ActivityEvent[]> {
    return this.events;
  }

  async recordRunStart(): Promise<void> {
    return;
  }

  async recordRunEnd(): Promise<void> {
    return;
  }
}
