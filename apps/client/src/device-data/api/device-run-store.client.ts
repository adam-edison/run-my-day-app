import type { SavedRun } from '@run-my-day/core/routine-run';
import {
  type DeviceRuns,
  type RunningDevice,
  toDeviceRuns,
  toTakenAt,
} from '@run-my-day/core/running-device';
import { eq, inArray } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data.domain';
import { deviceRun, deviceRunningDevice, outboxEntry } from '../device-data.schema';
import type { DeviceRunStoreInterface, RunsSave } from '../device-run.domain';
import { readStoredEntries } from './device-outbox.client';

export class DeviceRunStoreClient implements DeviceRunStoreInterface {
  private readonly database: DeviceDatabase;

  constructor(database: DeviceDatabase) {
    this.database = database;
  }

  readRuns(): DeviceRuns {
    return this.database.transaction(transaction => {
      const { elsewhere } = readDevice(transaction);
      return { runs: readRunRows(transaction), elsewhere };
    });
  }

  saveRun(run: SavedRun, save: RunsSave): void {
    this.database.transaction(transaction => {
      if (readDevice(transaction).elsewhere !== null) {
        return;
      }

      transaction
        .insert(deviceRun)
        .values({ id: run.runId, run })
        .onConflictDoUpdate({ target: deviceRun.id, set: { run } })
        .run();
      queueRuns(transaction, save);
    });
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

  takeRuns(save: RunsSave): void {
    this.database.transaction(transaction => {
      const device = readDevice(transaction);
      const lastTakenAt = Math.max(device.takenAt, device.elsewhere?.takenAt ?? 0);
      const takenAt = toTakenAt(save.now, lastTakenAt);
      insertRuns(transaction, device.elsewhere?.runs ?? []);
      transaction.update(deviceRunningDevice).set({ takenAt, elsewhere: null }).run();
      queueRuns(transaction, save);
    });
  }

  followServer(server: RunningDevice | null): void {
    this.database.transaction(transaction => {
      if (findQueuedSaveIds(transaction).length > 0) {
        return;
      }

      const { deviceId, takenAt, savedAt } = readDevice(transaction);
      const device = { deviceId, takenAt, savedAt, runs: readRunRows(transaction) };
      const { runs, elsewhere } = toDeviceRuns({ device, server });
      transaction.delete(deviceRun).run();
      insertRuns(transaction, runs);
      transaction.update(deviceRunningDevice).set({ elsewhere }).run();
    });
  }
}

function readDevice(transaction: DeviceTransaction) {
  const [device] = transaction.select().from(deviceRunningDevice).all();

  if (device === undefined) {
    throw new Error('The device database has no running device row');
  }

  return device;
}

function readRunRows(transaction: DeviceTransaction): SavedRun[] {
  const saved = transaction.select({ id: deviceRun.id }).from(deviceRun).all();
  const rows = saved.flatMap(({ id }) => {
    const isRun = eq(deviceRun.id, id);
    return transaction.select().from(deviceRun).where(isRun).all();
  });
  return rows.map(row => row.run);
}

function insertRuns(transaction: DeviceTransaction, runs: SavedRun[]): void {
  for (const run of runs) {
    transaction.insert(deviceRun).values({ id: run.runId, run }).onConflictDoNothing().run();
  }
}

function findQueuedSaveIds(transaction: DeviceTransaction): string[] {
  const entries = readStoredEntries(transaction);
  const saves = entries.filter(({ change }) => change.type === 'saveRunningDevice');
  return saves.filter(entry => entry.refusal === null).map(({ id }) => id);
}

function queueRuns(transaction: DeviceTransaction, { changeId, now }: RunsSave): void {
  const { deviceId, takenAt, savedAt: lastSavedAt } = readDevice(transaction);
  const savedAt = Math.max(now, lastSavedAt + 1);
  const request = { deviceId, takenAt, savedAt, runs: readRunRows(transaction) };
  const entries = readStoredEntries(transaction);
  const olderSaves = entries.filter(({ change }) => change.type === 'saveRunningDevice');
  const olderIds = olderSaves.map(({ id }) => id);
  const isOlderSave = inArray(outboxEntry.id, olderIds);
  transaction.delete(outboxEntry).where(isOlderSave).run();
  const change = { type: 'saveRunningDevice', request } as const;
  transaction.insert(outboxEntry).values({ id: changeId, change }).run();
  transaction.update(deviceRunningDevice).set({ savedAt }).run();
}
