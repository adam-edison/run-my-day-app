import { randomUUID } from 'node:crypto';

import type { ActivityEvent, NewActivityEvent } from '@run-my-day/core/activity-log';

import type { ActivityLogRepositoryInterface } from '../../../src/activity-log/activity-log.domain';

export class ActivityLogRepositoryFake implements ActivityLogRepositoryInterface {
  private readonly eventsByUser = new Map<string, ActivityEvent[]>();

  async addEvents(events: NewActivityEvent[], userId: string): Promise<void> {
    const savedEvents = this.eventsByUser.get(userId) ?? [];
    const newEvents = events.map(event => ({ ...event, id: randomUUID() }));
    this.eventsByUser.set(userId, [...savedEvents, ...newEvents]);
  }

  async findEvents(userId: string): Promise<ActivityEvent[]> {
    return [...(this.eventsByUser.get(userId) ?? [])];
  }
}
