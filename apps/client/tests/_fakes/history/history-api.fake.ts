import type { ActivityEvent } from '@run-my-day/core/activity-log';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';

export class HistoryApiFake implements HistoryApiInterface {
  private readonly events: ActivityEvent[];

  constructor(events: ActivityEvent[] = []) {
    this.events = events;
  }

  async listActivityLog(): Promise<ActivityEvent[]> {
    return this.events;
  }
}
