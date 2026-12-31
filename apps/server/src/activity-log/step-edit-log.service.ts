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

  async recordStepEdits({ editEventId, occurredAt, ...save }: StepEditRecord): Promise<void> {
    const changes = toStepChanges(save);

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
