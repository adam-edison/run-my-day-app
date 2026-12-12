import { randomUUID } from 'node:crypto';

import type {
  ActivityEvent,
  NewActivityEvent,
  TaskEditedEvent,
} from '@run-my-day/core/activity-log';

import type {
  ActivityLogRepositoryInterface,
  OpenEditEventQuery,
} from '../../../src/activity-log/activity-log.domain';

export class ActivityLogRepositoryFake implements ActivityLogRepositoryInterface {
  private readonly eventsByUser = new Map<string, ActivityEvent[]>();

  async addEvents(events: NewActivityEvent[], userId: string): Promise<string[]> {
    const savedEvents = this.eventsByUser.get(userId) ?? [];
    const newEvents = events.map(event => ({ ...event, id: randomUUID() }));
    this.eventsByUser.set(userId, [...savedEvents, ...newEvents]);
    return newEvents.map(({ id }) => id);
  }

  async findEvents(userId: string): Promise<ActivityEvent[]> {
    return [...(this.eventsByUser.get(userId) ?? [])];
  }

  async findOpenEditEvents(
    { id, itemId, since }: OpenEditEventQuery,
    userId: string
  ): Promise<TaskEditedEvent[]> {
    const events = await this.findEvents(userId);
    return events.filter(
      (event): event is TaskEditedEvent =>
        event.id === id &&
        event.itemId === itemId &&
        event.eventType === 'edited' &&
        event.occurredAt >= since
    );
  }

  async replaceEditedEvent(event: TaskEditedEvent, userId: string): Promise<void> {
    const events = await this.findEvents(userId);
    const replaced = events.map(saved => (saved.id === event.id ? event : saved));
    this.eventsByUser.set(userId, replaced);
  }

  async deleteEvent(id: string, userId: string): Promise<void> {
    const events = await this.findEvents(userId);
    const kept = events.filter(saved => saved.id !== id);
    this.eventsByUser.set(userId, kept);
  }
}
