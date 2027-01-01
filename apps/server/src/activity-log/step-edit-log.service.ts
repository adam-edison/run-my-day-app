import { toStepChanges, toStepEditAction } from '@run-my-day/core/activity-log';

import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';
import type {
  ItemEditLogServiceInterface,
  StepEditLogServiceInput,
  StepEditLogServiceInterface,
  StepEditRecord,
} from './activity-log.domain';

export class StepEditLogService implements StepEditLogServiceInterface {
  private readonly itemEditLogService: ItemEditLogServiceInterface;
  private readonly musicSettingService: MusicSettingServiceInterface;

  constructor({ itemEditLogService, musicSettingService }: StepEditLogServiceInput) {
    this.musicSettingService = musicSettingService;
    this.itemEditLogService = itemEditLogService;
  }

  async recordStepEdits({ editEventId, occurredAt, ...save }: StepEditRecord): Promise<void> {
    const steps = [...save.before.steps, ...save.after.steps];
    const playlists = await this.musicSettingService.findNamedPlaylists(steps);
    const changes = toStepChanges({ ...save, playlists });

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
