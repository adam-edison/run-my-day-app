import type { ActivityEvent, NewActivityEvent } from '@run-my-day/core/activity-log';
import {
  type LoggedRunEnd,
  type LoggedRunStart,
  toRunEndedEvents,
  toRunStartedEvent,
} from '@run-my-day/core/routine-run';

import { type LastTaskRun, toLastTaskRuns, toStepPlay } from '@run-my-day/core/skipped-task';

import type {
  ActivityLogRepositoryInterface,
  ActivityLogServiceInput,
  ActivityLogServiceInterface,
  DerivedIdClientInterface,
} from './activity-log.domain';

export class ActivityLogService implements ActivityLogServiceInterface {
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly derivedIdClient: DerivedIdClientInterface;
  private readonly userId: string;

  constructor({ signedInUser, activityLogRepository, derivedIdClient }: ActivityLogServiceInput) {
    this.userId = signedInUser.id;
    this.activityLogRepository = activityLogRepository;
    this.derivedIdClient = derivedIdClient;
  }

  findEvents(): Promise<ActivityEvent[]> {
    return this.activityLogRepository.findEvents(this.userId);
  }

  async findLastTaskRuns(): Promise<LastTaskRun[]> {
    const stepRuns = await this.activityLogRepository.findLastStepRuns(this.userId);
    const plays = stepRuns.flatMap(event => (event.eventType === 'run' ? [toStepPlay(event)] : []));
    return toLastTaskRuns(plays);
  }

  async recordRunStart(record: LoggedRunStart): Promise<void> {
    const event = toRunStartedEvent(record);
    await this.addRunEvent(record.runId, event, 'start');
  }

  async recordRunEnd(record: LoggedRunEnd): Promise<void> {
    const endedRunIds = await this.findEndedRunIds([record.runId]);

    if (endedRunIds.length > 0) {
      return;
    }

    const events = toRunEndedEvents(record);

    for (const [index, event] of events.entries()) {
      await this.addRunEvent(record.runId, event, `end ${index}`);
    }
  }

  async findEndedRunIds(runIds: string[]): Promise<string[]> {
    const endIds = runIds.map(runId => this.toRunEventId(runId, 'end 0'));
    const savedIds = await this.activityLogRepository.findSavedEventIds(endIds, this.userId);
    return runIds.filter((_, index) => savedIds.includes(endIds[index] ?? ''));
  }

  private async addRunEvent(runId: string, event: NewActivityEvent, name: string): Promise<void> {
    const id = this.toRunEventId(runId, name);
    await this.activityLogRepository.addEventWithId(event, id, this.userId);
  }

  private toRunEventId(runId: string, name: string): string {
    return this.derivedIdClient.toDerivedId(runId, `${this.userId} ${name}`);
  }
}
