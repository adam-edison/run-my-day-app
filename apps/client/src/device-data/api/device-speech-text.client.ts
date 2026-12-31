import { toRunnableTexts } from '@run-my-day/core/announcement';

import type { SpeechTextApiInterface } from '../../announcement/announcement.domain';
import type {
  DeviceDatabase,
  DeviceLoaderInterface,
  DeviceMomentSource,
  DeviceSpeechTexts,
  DeviceTaskListInput,
  TaskValuesMoment,
} from '../device-data.domain';
import { readRoutineRows } from '../device-store-rows.helpers';
import { readSpeechTextsOfTask, readTaskSpeechTexts } from '../device-speech-text-rows.helpers';
import { refreshTaskValues, toTaskValuesMoment } from '../device-task-values.helpers';

export class DeviceSpeechTextClient implements SpeechTextApiInterface {
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly momentSource: DeviceMomentSource;
  private lastRead: DeviceSpeechTexts | null = null;

  constructor({ deviceLoader, clock, deviceTimeZone }: DeviceTaskListInput) {
    this.deviceLoader = deviceLoader;
    this.momentSource = { clock, deviceTimeZone };
  }

  async listRunnableTexts(signal: AbortSignal, changedTaskId?: string): Promise<string[]> {
    if (changedTaskId !== undefined) {
      await this.deviceLoader.whenPainted();
    }

    const { database, store } = await this.deviceLoader.whenLoaded(signal);
    const versions = store.readHistory();
    const moment = toTaskValuesMoment(versions, this.momentSource);
    refreshTaskValues(database, moment);
    const routines = readRoutineRows(database).map(row => row.routine);
    const textsByTask = this.readTextsByTask(database, moment, changedTaskId);
    return toRunnableTexts({ routines, textsByTask });
  }

  private readTextsByTask(
    database: DeviceDatabase,
    { settings, today }: TaskValuesMoment,
    changedTaskId: string | undefined
  ): ReadonlyMap<string, string[]> {
    const { lastRead } = this;
    const isSameMoment = lastRead?.settings === settings && lastRead.today === today;
    const isKnown = isSameMoment && lastRead.database === database;
    const textsByTask =
      isKnown && changedTaskId !== undefined
        ? withTaskTexts(lastRead, changedTaskId)
        : readTaskSpeechTexts(database);
    this.lastRead = { database, settings, today, textsByTask };
    return textsByTask;
  }
}

function withTaskTexts(
  { database, textsByTask }: DeviceSpeechTexts,
  taskId: string
): ReadonlyMap<string, string[]> {
  const texts = readSpeechTextsOfTask(database, taskId);
  return new Map(textsByTask).set(taskId, texts);
}
