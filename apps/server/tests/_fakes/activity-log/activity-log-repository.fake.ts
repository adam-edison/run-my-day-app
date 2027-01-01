import { randomUUID } from 'node:crypto';

import type { ActivityEvent, NewActivityEvent } from '@run-my-day/core/activity-log';
import type { RoutineRunStart } from '@run-my-day/core/routine';

import {
  type ActivityLogRepositoryInterface,
  runEventTypes,
} from '../../../src/activity-log/activity-log.domain';

export class ActivityLogRepositoryFake implements ActivityLogRepositoryInterface {
  private readonly eventsByUser = new Map<string, ActivityEvent[]>();

  async addEvents(events: NewActivityEvent[], userId: string): Promise<string[]> {
    const savedEvents = this.eventsByUser.get(userId) ?? [];
    const newEvents = events.map(event => ({ ...event, id: randomUUID() }));
    this.eventsByUser.set(userId, [...savedEvents, ...newEvents]);
    return newEvents.map(({ id }) => id);
  }

  async addEventWithId(event: NewActivityEvent, id: string, userId: string): Promise<string[]> {
    const allEvents = [...this.eventsByUser.values()].flat();
    const isTaken = allEvents.some(saved => saved.id === id);

    if (isTaken) {
      return [];
    }

    const savedEvents = this.eventsByUser.get(userId) ?? [];
    this.eventsByUser.set(userId, [...savedEvents, { ...event, id }]);
    return [id];
  }

  async findEvents(userId: string): Promise<ActivityEvent[]> {
    return [...(this.eventsByUser.get(userId) ?? [])];
  }

  async findSavedEventIds(ids: string[], userId: string): Promise<string[]> {
    const events = await this.findEvents(userId);
    return events.map(event => event.id).filter(id => ids.includes(id));
  }

  async findLatestChanges(itemId: string, userId: string): Promise<ActivityEvent[]> {
    const events = await this.findEvents(userId);
    const itemEvents = events.filter(
      event => event.itemId === itemId && !runEventTypes.includes(event.eventType)
    );
    return itemEvents.slice(-1);
  }

  async findItemEvents(itemIds: string[], userId: string): Promise<ActivityEvent[]> {
    const events = await this.findEvents(userId);
    return events.filter(event => itemIds.includes(event.itemId));
  }

  async findLatestRunStarts(userId: string): Promise<RoutineRunStart[]> {
    const events = await this.findEvents(userId);
    const starts = events
      .filter(event => event.itemType === 'routine' && event.eventType === 'runStarted')
      .sort((first, second) => Date.parse(first.occurredAt) - Date.parse(second.occurredAt));
    const latestPairs = starts.map(event => [event.itemId, event.occurredAt] as const);
    return [...new Map(latestPairs)].map(([routineId, startedAt]) => ({ routineId, startedAt }));
  }

  async findLastStepRuns(userId: string): Promise<ActivityEvent[]> {
    const events = await this.findEvents(userId);
    const stepRuns = events
      .flatMap(event => (event.eventType === 'run' ? [event] : []))
      .sort((first, second) => Date.parse(first.occurredAt) - Date.parse(second.occurredAt));
    const runPairs = stepRuns.map(({ changes }) => [changes.taskId, changes.runId] as const);
    const lastRunIds = new Map(runPairs);
    return stepRuns.filter(({ changes }) => lastRunIds.get(changes.taskId) === changes.runId);
  }

  async replaceEvent(event: ActivityEvent, userId: string): Promise<void> {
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
