import type { ActivityEvent, NewActivityEvent } from '@run-my-day/core/activity-log';
import {
  type RunEndRecord,
  type RunStartRecord,
  toRunEndedEvents,
  toRunStartedEvent,
} from '@run-my-day/core/routine-run';

import type {
  ActivityLogRepositoryInterface,
  ActivityLogServiceInput,
  ActivityLogServiceInterface,
  EditEventIdClientInterface,
} from './activity-log.domain';

export class ActivityLogService implements ActivityLogServiceInterface {
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly editEventIdClient: EditEventIdClientInterface;
  private readonly userId: string;

  constructor({ signedInUser, activityLogRepository, editEventIdClient }: ActivityLogServiceInput) {
    this.userId = signedInUser.id;
    this.activityLogRepository = activityLogRepository;
    this.editEventIdClient = editEventIdClient;
  }

  findEvents(): Promise<ActivityEvent[]> {
    return this.activityLogRepository.findEvents(this.userId);
  }

  async recordRunStart(record: RunStartRecord): Promise<void> {
    const event = toRunStartedEvent(record);
    await this.addRunEvent(record.runId, event, 'start');
  }

  async recordRunEnd(record: RunEndRecord): Promise<void> {
    const events = toRunEndedEvents(record);

    for (const [index, event] of events.entries()) {
      await this.addRunEvent(record.runId, event, `end ${index}`);
    }
  }

  private async addRunEvent(runId: string, event: NewActivityEvent, name: string): Promise<void> {
    const id = this.editEventIdClient.toDerivedId(runId, `${this.userId} ${name}`);
    await this.activityLogRepository.addEventWithId(event, id, this.userId);
  }
}
