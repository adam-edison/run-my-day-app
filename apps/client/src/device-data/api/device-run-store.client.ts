import { type BackgroundTask, type EventMemory, type SavedRun } from '@run-my-day/core/routine-run';
import {
  type DeviceRuns,
  type JoinedDeviceRuns,
  type RunningDevice,
  toDeviceRuns,
  toEarlyStepEnds,
  toTakenAt,
} from '@run-my-day/core/running-device';
import type { OutboxEntry } from '@run-my-day/core/sync';
import { eq, inArray } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data.domain';
import { deviceRun, deviceRunningDevice, outboxEntry } from '../device-data.schema';
import type { DeviceRunStoreInterface, FollowedRuns, RunsSave } from '../device-run.domain';
import {
  readDevice,
  readMemory,
  readRun,
  readTasks,
  writeMemory,
  writeTasks,
} from '../device-run-rows.helpers';
import { readStoredEntries } from './device-outbox.client';

const emptyContents: Omit<DeviceRuns, 'elsewhere'> = {
  runs: [],
  background: [],
  eventMemory: { blocks: [], toldEventIds: [] },
};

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
      const { deviceId, takenAt, savedAt, earlyStepEnds } = readDevice(transaction);
      const { runs, background, eventMemory } = this.readDeviceRuns(transaction);
      return { deviceId, takenAt, savedAt, runs, background, earlyStepEnds, eventMemory };
    });
  }

  saveRun(run: SavedRun, save: RunsSave): void {
    const isSaved = this.database.transaction(transaction => {
      const device = readDevice(transaction);

      if (device.elsewhere !== null) {
        return false;
      }

      transaction
        .insert(deviceRun)
        .values({ id: run.runId, run })
        .onConflictDoUpdate({ target: deviceRun.id, set: { run } })
        .run();

      if (device.takenAt === 0) {
        transaction.update(deviceRunningDevice).set({ takenAt: save.now }).run();
      }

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
      const { elsewhere, earlyStepEnds: known } = readDevice(transaction);
      const saved = readTasks(transaction);

      if (elsewhere !== null || JSON.stringify(saved) === JSON.stringify(tasks)) {
        return;
      }

      const earlyStepEnds = toEarlyStepEnds({ saved, tasks, known }, save.now);
      writeTasks(transaction, tasks);
      transaction.update(deviceRunningDevice).set({ earlyStepEnds }).run();
      queueRuns(transaction, save);
    });
  }

  saveEventMemory(memory: EventMemory, save: RunsSave): void {
    this.database.transaction(transaction => {
      const { elsewhere, takenAt } = readDevice(transaction);
      const saved = readMemory(transaction);

      if (elsewhere !== null || JSON.stringify(saved) === JSON.stringify(memory)) {
        return;
      }

      writeMemory(transaction, memory);

      if (takenAt > 0) {
        queueRuns(transaction, save);
      }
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
      const { deviceId, takenAt, savedAt, earlyStepEnds } = readDevice(transaction);
      const own = { deviceId, takenAt, savedAt, earlyStepEnds };
      const device = { ...own, ...this.readDeviceRuns(transaction) };
      const joined = toDeviceRuns({ device, server });
      const { elsewhere } = joined;
      const saved = elsewhere ?? joined;
      const entries = readStoredEntries(transaction);
      const isSaveWaiting = entries.some(entry => isRunsSave(entry) && entry.refusal === null);

      if (isSaveWaiting || hasSameRuns(device, joined)) {
        return { ...joined, isSaved: false };
      }

      transaction.delete(deviceRun).run();

      for (const run of saved.runs) {
        transaction.insert(deviceRun).values({ id: run.runId, run }).run();
      }

      writeTasks(transaction, saved.background);
      writeMemory(transaction, saved.eventMemory);
      transaction
        .update(deviceRunningDevice)
        .set({
          earlyStepEnds: saved.earlyStepEnds,
          elsewhere: elsewhere === null ? null : toDeviceFields(elsewhere),
        })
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
    const { elsewhere, earlyStepEnds } = readDevice(transaction);
    const saved = transaction.select({ id: deviceRun.id }).from(deviceRun).all();
    const runs = saved.map(({ id }) => this.knownRuns.get(id) ?? readRun(transaction, id));
    this.knowOnly(runs);
    const contents = {
      runs,
      background: readTasks(transaction),
      eventMemory: readMemory(transaction),
    };
    return elsewhere === null
      ? { ...contents, elsewhere: null }
      : { ...emptyContents, elsewhere: { ...elsewhere, ...contents, earlyStepEnds } };
  }
}

function hasSameRuns(device: JoinedDeviceRuns, followed: JoinedDeviceRuns): boolean {
  const areRunsKept = hasSameItems(device.runs, followed.runs);
  const areTasksKept = hasSameItems(device.background, followed.background);
  const isMemoryKept = JSON.stringify(device.eventMemory) === JSON.stringify(followed.eventMemory);
  const areEndsKept = hasSameItems(device.earlyStepEnds, followed.earlyStepEnds);
  const areContentsKept = areRunsKept && areTasksKept && isMemoryKept && areEndsKept;
  return areContentsKept && followed.elsewhere === device.elsewhere;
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
