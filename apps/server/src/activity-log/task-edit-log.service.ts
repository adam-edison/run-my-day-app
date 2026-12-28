import {
  type EditEventAction,
  type NewActivityEvent,
  toEditEventAction,
  toOpenEditEvents,
} from '@run-my-day/core/activity-log';

import type {
  ActivityLogRepositoryInterface,
  TaskEditLogServiceInput,
  TaskEditLogServiceInterface,
  TaskEditRecord,
} from './activity-log.domain';

export class TaskEditLogService implements TaskEditLogServiceInterface {
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, activityLogRepository }: TaskEditLogServiceInput) {
    this.userId = signedInUser.id;
    this.activityLogRepository = activityLogRepository;
  }

  async recordTaskEdits({
    taskId,
    editEventId,
    edits,
    occurredAt,
  }: TaskEditRecord): Promise<string[]> {
    const latestEvents =
      editEventId === null
        ? []
        : await this.activityLogRepository.findLatestChanges(taskId, this.userId);
    const openEvents = toOpenEditEvents({ latestEvents, editEventId, now: occurredAt });
    const action = toEditEventAction(openEvents, edits);
    return this.applyEditAction(action, editEventId);
  }

  private async applyEditAction(
    action: EditEventAction,
    editEventId: string | null
  ): Promise<string[]> {
    if (action.type === 'add') {
      return this.addEditEvent(action.event, editEventId);
    }

    if (action.type === 'replace') {
      await this.activityLogRepository.replaceEvent(action.event, this.userId);
      return [action.event.id];
    }

    if (action.type === 'delete') {
      await this.activityLogRepository.deleteEvent(action.id, this.userId);
      return [];
    }

    return action.type === 'keep' ? [action.id] : [];
  }

  private async addEditEvent(
    event: NewActivityEvent,
    editEventId: string | null
  ): Promise<string[]> {
    const added =
      editEventId === null
        ? []
        : await this.activityLogRepository.addEventWithId(event, editEventId, this.userId);

    if (added.length > 0) {
      return added;
    }

    return this.activityLogRepository.addEvents([event], this.userId);
  }
}
