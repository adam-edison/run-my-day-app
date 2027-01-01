import type {
  BackgroundTask,
  EventMemory,
  LoggedRunEnd,
  RunLogApiInterface,
  LoggedRunStart,
  RunStoreInterface,
  SavedRun,
} from '@run-my-day/core/routine-run';
import type { DeviceRuns } from '@run-my-day/core/running-device';
import type { OutboxChange } from '@run-my-day/core/sync';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type { IdClientInterface } from '../../id/id.domain';
import type {
  DeviceChange,
  DeviceLoaderInterface,
  DeviceStores,
  DeviceClientInput,
} from '../device-data.domain';
import type { RunsSave } from '../device-run.domain';

const LONGEST_NEWEST_READ_MILLISECONDS = 2000;

export class DeviceRunClient implements RunStoreInterface, RunLogApiInterface {
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly ids: IdClientInterface;
  private readonly clock: ClockClientInterface;

  constructor(input: DeviceClientInput) {
    this.clock = input.clock;
    this.deviceLoader = input.deviceLoader;
    this.ids = input.ids;
  }

  async readRuns(): Promise<DeviceRuns> {
    await this.deviceLoader.whenSaved();
    const { runs } = await this.deviceLoader.whenOpen();
    return runs.readRuns();
  }

  async readNewestRuns(): Promise<DeviceRuns> {
    await this.deviceLoader.whenSaved();
    const deadline = AbortSignal.timeout(LONGEST_NEWEST_READ_MILLISECONDS);
    return this.deviceLoader.refreshRuns(deadline).catch(() => this.readRuns());
  }

  async takeRuns(takenAt: number): Promise<void> {
    const { runs } = await this.openAfterPaint();
    runs.takeRuns({ ...this.toRunsSave(), now: takenAt });
    this.deviceLoader.noticeTakenRuns();
    this.deviceLoader.queueRuns();
  }

  async saveRun(run: SavedRun): Promise<void> {
    const { runs } = await this.openAfterPaint();
    const save = this.toRunsSave();
    runs.saveRun(run, save);
    this.deviceLoader.queueRuns();
  }

  async removeRun(runId: string): Promise<void> {
    const { runs } = await this.openAfterPaint();
    const save = this.toRunsSave();
    runs.removeRun(runId, save);
    this.deviceLoader.queueRuns();
  }

  async saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void> {
    const { runs } = await this.openAfterPaint();
    const save = this.toRunsSave();
    runs.saveBackgroundTasks(tasks, save);
    this.deviceLoader.queueRuns();
  }

  async saveEventMemory(memory: EventMemory): Promise<void> {
    const { runs } = await this.openAfterPaint();
    const save = this.toRunsSave();
    runs.saveEventMemory(memory, save);
    this.deviceLoader.queueRuns();
  }

  async recordRunStart(request: LoggedRunStart): Promise<void> {
    const { store } = await this.openAfterPaint();
    const change = this.toDeviceChange({ type: 'recordRunStart', request });

    if ('routineId' in request) {
      store.saveRunStart(request, change);
    } else {
      store.queueChange(change);
    }

    this.deviceLoader.queueRuns();
  }

  async recordRunEnd(request: LoggedRunEnd): Promise<void> {
    const { store } = await this.openAfterPaint();
    const change = this.toDeviceChange({ type: 'recordRunEnd', request });
    store.saveRunEnd(request, change);
    this.deviceLoader.queueRuns();
  }

  private async openAfterPaint(): Promise<DeviceStores> {
    await this.deviceLoader.whenPainted();
    return this.deviceLoader.whenOpen();
  }

  private toRunsSave(): RunsSave {
    const now = this.clock.now();
    return { changeId: this.ids.createId(), now: now.getTime() };
  }

  private toDeviceChange(
    change: Extract<OutboxChange, { type: 'recordRunStart' | 'recordRunEnd' }>
  ): DeviceChange {
    return { entry: { id: this.ids.createId(), change }, itemId: change.request.runId };
  }
}
