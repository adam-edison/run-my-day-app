import {
  type EditEventAction,
  type StepChange,
  toOpenStepEvents,
  toStepChanges,
  toStepEditAction,
} from '@run-my-day/core/activity-log';

import type {
  ActivityLogRepositoryInterface,
  EditEventIdClientInterface,
  StepEditLogServiceInput,
  StepEditLogServiceInterface,
  StepEditRecord,
} from './activity-log.domain';

export class StepEditLogService implements StepEditLogServiceInterface {
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly editEventIdClient: EditEventIdClientInterface;
  private readonly userId: string;

  constructor({ signedInUser, activityLogRepository, editEventIdClient }: StepEditLogServiceInput) {
    this.userId = signedInUser.id;
    this.activityLogRepository = activityLogRepository;
    this.editEventIdClient = editEventIdClient;
  }

  async recordStepEdits({ before, after, editEventId, occurredAt }: StepEditRecord): Promise<void> {
    const changes = toStepChanges(before, after);

    for (const change of changes) {
      await this.recordStepEdit(change, editEventId, occurredAt);
    }
  }

  private async recordStepEdit(
    change: StepChange,
    editEventId: string | null,
    occurredAt: string
  ): Promise<void> {
    if (editEventId === null) {
      const action = toStepEditAction([], change, occurredAt);
      await this.applyAction(action, []);
      return;
    }

    const eventId = this.editEventIdClient.toStepEventId(editEventId, change.stepId);
    const latestEvents = await this.activityLogRepository.findLatestEvents(
      change.stepId,
      this.userId
    );
    const openEvents = toOpenStepEvents(latestEvents, eventId, occurredAt);
    const action = toStepEditAction(openEvents, change, occurredAt);
    await this.applyAction(action, [eventId]);
  }

  private async applyAction(action: EditEventAction, eventIds: string[]): Promise<void> {
    if (action.type === 'add') {
      await this.addEvent(action, eventIds);
      return;
    }

    if (action.type === 'replace') {
      await this.activityLogRepository.replaceEvent(action.event, this.userId);
      return;
    }

    if (action.type === 'delete') {
      await this.activityLogRepository.deleteEvent(action.id, this.userId);
    }
  }

  private async addEvent(
    { event }: Extract<EditEventAction, { type: 'add' }>,
    eventIds: string[]
  ): Promise<void> {
    const [eventId] = eventIds;
    const added =
      eventId === undefined
        ? []
        : await this.activityLogRepository.addEventWithId(event, eventId, this.userId);

    if (added.length === 0) {
      await this.activityLogRepository.addEvents([event], this.userId);
    }
  }
}
