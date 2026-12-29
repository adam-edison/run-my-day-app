import { type EditEventAction, toOpenItemEvents } from '@run-my-day/core/activity-log';

import type {
  ActivityLogRepositoryInterface,
  DerivedIdClientInterface,
  ItemEdit,
  ItemEditLogServiceInput,
  ItemEditLogServiceInterface,
} from './activity-log.domain';

export class ItemEditLogService implements ItemEditLogServiceInterface {
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly derivedIdClient: DerivedIdClientInterface;
  private readonly userId: string;

  constructor({ signedInUser, activityLogRepository, derivedIdClient }: ItemEditLogServiceInput) {
    this.userId = signedInUser.id;
    this.activityLogRepository = activityLogRepository;
    this.derivedIdClient = derivedIdClient;
  }

  async recordItemEdit({ itemId, editEventId, occurredAt, toAction }: ItemEdit): Promise<void> {
    if (editEventId === null) {
      const action = toAction([]);
      await this.applyAction(action, []);
      return;
    }

    const eventId = this.derivedIdClient.toDerivedId(editEventId, itemId);
    const latestEvents = await this.activityLogRepository.findLatestChanges(itemId, this.userId);
    const openEvents = toOpenItemEvents(latestEvents, eventId, occurredAt);
    const action = toAction(openEvents);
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
