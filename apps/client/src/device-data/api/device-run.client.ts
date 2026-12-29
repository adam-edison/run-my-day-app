import type {
  BackgroundTask,
  EventMemory,
  LoggedRunEnd,
  RunLogApiInterface,
  LoggedRunStart,
  RunStoreInterface,
  SavedRun,
  StoredRun,
} from '@run-my-day/core/routine-run';
import type { OutboxChange } from '@run-my-day/core/sync';
import { eq } from 'drizzle-orm';

import type { IdClientInterface } from '../../id/id.domain';
import type { DeviceChange, DeviceLoaderInterface } from '../device-data.domain';
import { deviceBackgroundTasks, deviceEventMemory, deviceRun } from '../device-data.schema';

const BACKGROUND_TASKS_ID = 1;
const EVENT_MEMORY_ID = 1;

export class DeviceRunClient implements RunStoreInterface, RunLogApiInterface {
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly ids: IdClientInterface;

  constructor(deviceLoader: DeviceLoaderInterface, ids: IdClientInterface) {
    this.deviceLoader = deviceLoader;
    this.ids = ids;
  }

  async readRuns(): Promise<StoredRun[]> {
    const { database } = await this.deviceLoader.whenOpen();
    const saved = database.select({ id: deviceRun.id }).from(deviceRun).all();
    const rows = saved.flatMap(({ id }) => {
      const isRun = eq(deviceRun.id, id);
      return database.select().from(deviceRun).where(isRun).all();
    });
    return rows.map(row => row.run);
  }

  async saveRun(run: SavedRun): Promise<void> {
    const { database } = await this.deviceLoader.whenOpen();
    database
      .insert(deviceRun)
      .values({ id: run.runId, run })
      .onConflictDoUpdate({ target: deviceRun.id, set: { run } })
      .run();
  }

  async removeRun(runId: string): Promise<void> {
    const { database } = await this.deviceLoader.whenOpen();
    const isRun = eq(deviceRun.id, runId);
    database.delete(deviceRun).where(isRun).run();
  }

  async readBackgroundTasks(): Promise<BackgroundTask[]> {
    const { database } = await this.deviceLoader.whenOpen();
    const saved = database.select().from(deviceBackgroundTasks).get();
    return saved?.tasks ?? [];
  }

  async saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void> {
    const { database } = await this.deviceLoader.whenOpen();
    database
      .insert(deviceBackgroundTasks)
      .values({ id: BACKGROUND_TASKS_ID, tasks })
      .onConflictDoUpdate({ target: deviceBackgroundTasks.id, set: { tasks } })
      .run();
  }

  async readEventMemory(): Promise<EventMemory> {
    const { database } = await this.deviceLoader.whenOpen();
    const saved = database.select().from(deviceEventMemory).get();
    return saved?.memory ?? { blocks: [], toldEventIds: [] };
  }

  async saveEventMemory(memory: EventMemory): Promise<void> {
    const { database } = await this.deviceLoader.whenOpen();
    database
      .insert(deviceEventMemory)
      .values({ id: EVENT_MEMORY_ID, memory })
      .onConflictDoUpdate({ target: deviceEventMemory.id, set: { memory } })
      .run();
  }

  async recordRunStart(request: LoggedRunStart): Promise<void> {
    const { store } = await this.deviceLoader.whenOpen();
    const change = this.toDeviceChange({ type: 'recordRunStart', request });

    if ('routineId' in request) {
      store.saveRunStart(request, change);
    } else {
      store.queueChange(change);
    }

    this.deviceLoader.queueChange();
  }

  async recordRunEnd(request: LoggedRunEnd): Promise<void> {
    const { store } = await this.deviceLoader.whenOpen();
    const change = this.toDeviceChange({ type: 'recordRunEnd', request });
    store.queueChange(change);
    this.deviceLoader.queueChange();
  }

  private toDeviceChange(
    change: Extract<OutboxChange, { type: 'recordRunStart' | 'recordRunEnd' }>
  ): DeviceChange {
    return { entry: { id: this.ids.createId(), change }, itemId: change.request.runId };
  }
}
