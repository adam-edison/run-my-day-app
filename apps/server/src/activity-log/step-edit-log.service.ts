import { toStepChanges, toStepEditAction } from '@run-my-day/core/activity-log';

import type {
  ItemEditLogServiceInterface,
  StepEditLogServiceInput,
  StepEditLogServiceInterface,
  StepEditRecord,
} from './activity-log.domain';

export class StepEditLogService implements StepEditLogServiceInterface {
  private readonly itemEditLogService: ItemEditLogServiceInterface;

  constructor({ itemEditLogService }: StepEditLogServiceInput) {
    this.itemEditLogService = itemEditLogService;
  }

  async recordStepEdits({ before, after, editEventId, occurredAt }: StepEditRecord): Promise<void> {
    const changes = toStepChanges(before, after);

    for (const change of changes) {
      await this.itemEditLogService.recordItemEdit({
        itemId: change.stepId,
        editEventId,
        occurredAt,
        toAction: openEvents => toStepEditAction(openEvents, change, occurredAt),
      });
    }
  }
}
