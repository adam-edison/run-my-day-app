import { toGroupChanges, toGroupEditAction } from '@run-my-day/core/activity-log';

import type {
  GroupEditLogServiceInput,
  GroupEditLogServiceInterface,
  GroupEditRecord,
  ItemEditLogServiceInterface,
} from './activity-log.domain';

export class GroupEditLogService implements GroupEditLogServiceInterface {
  private readonly itemEditLogService: ItemEditLogServiceInterface;

  constructor({ itemEditLogService }: GroupEditLogServiceInput) {
    this.itemEditLogService = itemEditLogService;
  }

  async recordGroupEdits({
    before,
    after,
    editEventId,
    occurredAt,
  }: GroupEditRecord): Promise<void> {
    const changes = toGroupChanges(before, after);

    for (const change of changes) {
      await this.itemEditLogService.recordItemEdit({
        itemId: change.groupId,
        editEventId,
        occurredAt,
        toAction: openEvents => toGroupEditAction(openEvents, change, occurredAt),
      });
    }
  }
}
