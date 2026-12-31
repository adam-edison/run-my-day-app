import type { ActivityEvent } from '@run-my-day/core/activity-log';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';
import {
  type RunEndRecord,
  type RunLogApiInterface,
  type RunStartRecord,
  toRunEndedEvents,
  toRunStartedEvent,
} from '@run-my-day/core/routine-run';

export class RunHistoryFake implements HistoryApiInterface, RunLogApiInterface {
  private readonly events: ActivityEvent[] = [];

  async recordRunStart(record: RunStartRecord): Promise<void> {
    this.add([toRunStartedEvent(record)]);
  }

  async recordRunEnd(record: RunEndRecord): Promise<void> {
    this.add(toRunEndedEvents(record));
  }

  async listActivityLog(): Promise<ActivityEvent[]> {
    return [...this.events];
  }

  private add(events: Omit<ActivityEvent, 'id'>[]): void {
    const added = events.map((event, index) => ({
      ...event,
      id: `event-${this.events.length + index}`,
    }));
    this.events.push(...(added as ActivityEvent[]));
  }
}
