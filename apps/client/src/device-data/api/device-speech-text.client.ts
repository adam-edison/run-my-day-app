import { toRunnableTexts } from '@run-my-day/core/announcement';

import type { SpeechTextApiInterface } from '../../announcement/announcement.domain';
import type {
  DeviceLoaderInterface,
  DeviceMomentSource,
  DeviceTaskListInput,
} from '../device-data.domain';
import { readRoutineRows } from '../device-store-rows.helpers';
import { readTaskSpeechTexts } from '../device-task-list.helpers';
import { refreshTaskValues, toTaskValuesMoment } from '../device-task-values.helpers';

export class DeviceSpeechTextClient implements SpeechTextApiInterface {
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly momentSource: DeviceMomentSource;

  constructor({ deviceLoader, clock, deviceTimeZone }: DeviceTaskListInput) {
    this.deviceLoader = deviceLoader;
    this.momentSource = { clock, deviceTimeZone };
  }

  async listRunnableTexts(signal: AbortSignal): Promise<string[]> {
    const { database, store } = await this.deviceLoader.whenLoaded(signal);
    const versions = store.readHistory();
    const moment = toTaskValuesMoment(versions, this.momentSource);
    refreshTaskValues(database, moment);
    const routines = readRoutineRows(database).map(row => row.routine);
    return toRunnableTexts({ routines, textsByTask: readTaskSpeechTexts(database) });
  }
}
