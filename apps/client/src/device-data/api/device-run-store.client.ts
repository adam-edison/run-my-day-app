import {
  type BackgroundTask,
  type SavedRun,
  type StoredRun,
  toCurrentBackgroundTask,
  toCurrentRun,
} from '@run-my-day/core/routine-run';
import {
  type DeviceRuns,
  type RunningDevice,
  toDeviceRuns,
  toTakenAt,
} from '@run-my-day/core/running-device';
import type { OutboxEntry } from '@run-my-day/core/sync';
import { eq, inArray, sql } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data.domain';
import {
  deviceBackgroundTasks,
  deviceRun,
  deviceRunningDevice,
  outboxEntry,
} from '../device-data.schema';
import type { DeviceRunStoreInterface, FollowedRuns, RunsSave } from '../device-run.domain';
import { readStoredEntries } from './device-outbox.client';

const LONGEST_PIECE = 100_000;

const BACKGROUND_TASKS_ID = 1;

export class DeviceRunStoreClient implements DeviceRunStoreInterface {
  private readonly database: DeviceDatabase;
  private readonly knownRuns = new Map<string, SavedRun>();

  constructor(database: DeviceDatabase) {
    this.database = database;
  }

  readRuns(): DeviceRuns {
    return this.database.transaction(transaction => this.readDeviceRuns(transaction));
  }

  readRunningDevice(): RunningDevice {
    return this.database.transaction(transaction => {
      const { deviceId, takenAt, savedAt } = readDevice(transaction);
      const { runs, background } = this.readDeviceRuns(transaction);
      return { deviceId, takenAt, savedAt, runs, background };
    });
  }

  saveRun(run: SavedRun, save: RunsSave): void {
    const isSaved = this.database.transaction(transaction => {
      if (readDevice(transaction).elsewhere !== null) {
        return false;
      }

      transaction
        .insert(deviceRun)
        .values({ id: run.runId, run })
        .onConflictDoUpdate({ target: deviceRun.id, set: { run } })
        .run();
      queueRuns(transaction, save);
      return true;
    });

    if (isSaved) {
      this.knownRuns.set(run.runId, run);
    }
  }

  removeRun(runId: string, save: RunsSave): void {
    this.database.transaction(transaction => {
      if (readDevice(transaction).elsewhere !== null) {
        return;
      }

      const isRun = eq(deviceRun.id, runId);
      transaction.delete(deviceRun).where(isRun).run();
      queueRuns(transaction, save);
    });
  }

  saveBackgroundTasks(tasks: BackgroundTask[], save: RunsSave): void {
    this.database.transaction(transaction => {
      const isElsewhere = readDevice(transaction).elsewhere !== null;
      const saved = readTasks(transaction);

      if (isElsewhere || JSON.stringify(saved) === JSON.stringify(tasks)) {
        return;
      }

      writeTasks(transaction, tasks);
      queueRuns(transaction, save);
    });
  }

  takeRuns(save: RunsSave): void {
    this.database.transaction(transaction => {
      const device = readDevice(transaction);
      const lastTakenAt = Math.max(device.takenAt, device.elsewhere?.takenAt ?? 0);
      const takenAt = toTakenAt(save.now, lastTakenAt);
      transaction.update(deviceRunningDevice).set({ takenAt, elsewhere: null }).run();
      queueRuns(transaction, save);
    });
  }

  followServer(server: RunningDevice | null): FollowedRuns {
    const followed = this.database.transaction((transaction): FollowedRuns => {
      const { deviceId, takenAt, savedAt } = readDevice(transaction);
      const device = { deviceId, takenAt, savedAt, ...this.readDeviceRuns(transaction) };
      const joined = toDeviceRuns({ device, server });
      const { runs, background, elsewhere } = joined;
      const entries = readStoredEntries(transaction);
      const isSaveWaiting = entries.some(entry => isRunsSave(entry) && entry.refusal === null);

      if (isSaveWaiting || hasSameRuns(device, joined)) {
        return { ...joined, isSaved: false };
      }

      transaction.delete(deviceRun).run();

      for (const run of elsewhere?.runs ?? runs) {
        transaction.insert(deviceRun).values({ id: run.runId, run }).run();
      }

      writeTasks(transaction, elsewhere?.background ?? background);
      transaction
        .update(deviceRunningDevice)
        .set({ elsewhere: elsewhere === null ? null : toDeviceFields(elsewhere) })
        .run();
      return { ...joined, isSaved: true };
    });

    if (followed.isSaved) {
      this.knowOnly(followed.elsewhere?.runs ?? followed.runs);
    }

    return followed;
  }

  private knowOnly(runs: SavedRun[]): void {
    this.knownRuns.clear();
    runs.forEach(run => this.knownRuns.set(run.runId, run));
  }

  private readDeviceRuns(transaction: DeviceTransaction): DeviceRuns {
    const { elsewhere } = readDevice(transaction);
    const saved = transaction.select({ id: deviceRun.id }).from(deviceRun).all();
    const runs = saved.map(({ id }) => this.knownRuns.get(id) ?? readRun(transaction, id));
    this.knowOnly(runs);
    const background = readTasks(transaction);
    return elsewhere === null
      ? { runs, background, elsewhere: null }
      : { runs: [], background: [], elsewhere: { ...elsewhere, runs, background } };
  }
}

function readDevice(transaction: DeviceTransaction) {
  const [device] = transaction.select().from(deviceRunningDevice).all();

  if (device === undefined) {
    throw new Error('The device database has no running device row');
  }

  return device;
}

function readTasks(transaction: DeviceTransaction): BackgroundTask[] {
  const saved = transaction.select().from(deviceBackgroundTasks).get();
  return (saved?.tasks ?? []).map(toCurrentBackgroundTask);
}

function writeTasks(transaction: DeviceTransaction, tasks: BackgroundTask[]): void {
  transaction
    .insert(deviceBackgroundTasks)
    .values({ id: BACKGROUND_TASKS_ID, tasks })
    .onConflictDoUpdate({ target: deviceBackgroundTasks.id, set: { tasks } })
    .run();
}

function readRun(transaction: DeviceTransaction, id: string): SavedRun {
  const isRun = eq(deviceRun.id, id);
  const length = sql<number>`length(${deviceRun.run})`;
  const row = transaction.select({ length }).from(deviceRun).where(isRun).get();
  const pieceCount = Math.ceil((row?.length ?? 0) / LONGEST_PIECE);
  const pieces = Array.from({ length: pieceCount }, (_, index) => {
    const start = index * LONGEST_PIECE + 1;
    const text = sql<string>`substr(${deviceRun.run}, ${start}, ${LONGEST_PIECE})`;
    return transaction.select({ text }).from(deviceRun).where(isRun).get()?.text ?? '';
  });
  const text = pieces.join('');
  const run = JSON.parse(text) as StoredRun;
  return toCurrentRun(run);
}

function hasSameRuns(device: DeviceRuns, followed: DeviceRuns): boolean {
  const areRunsKept = hasSameItems(device.runs, followed.runs);
  const areTasksKept = hasSameItems(device.background, followed.background);
  return areRunsKept && areTasksKept && followed.elsewhere === device.elsewhere;
}

function hasSameItems<Item>(items: Item[], others: Item[]): boolean {
  return items.length === others.length && others.every(other => items.includes(other));
}

function toDeviceFields({ deviceId, takenAt, savedAt }: RunningDevice) {
  return { deviceId, takenAt, savedAt };
}

function isRunsSave({ change }: OutboxEntry): boolean {
  return change.type === 'saveRunningDevice';
}

function queueRuns(transaction: DeviceTransaction, { changeId, now }: RunsSave): void {
  const { deviceId, savedAt: lastSavedAt } = readDevice(transaction);
  const savedAt = Math.max(now, lastSavedAt + 1);
  const entries = readStoredEntries(transaction);
  const olderSaves = entries.filter(isRunsSave);
  const olderIds = olderSaves.map(({ id }) => id);
  const isOlderSave = inArray(outboxEntry.id, olderIds);
  transaction.delete(outboxEntry).where(isOlderSave).run();
  const change = { type: 'saveRunningDevice', request: { deviceId } } as const;
  transaction.insert(outboxEntry).values({ id: changeId, change }).run();
  transaction.update(deviceRunningDevice).set({ savedAt }).run();
}
