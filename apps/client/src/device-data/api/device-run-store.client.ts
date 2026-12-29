import { type SavedRun, type StoredRun, toRunWithSource } from '@run-my-day/core/routine-run';
import {
  type DeviceRuns,
  type RunningDevice,
  toDeviceRuns,
  toTakenAt,
} from '@run-my-day/core/running-device';
import type { OutboxEntry } from '@run-my-day/core/sync';
import { eq, inArray, sql } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data.domain';
import { deviceRun, deviceRunningDevice, outboxEntry } from '../device-data.schema';
import type { DeviceRunStoreInterface, FollowedRuns, RunsSave } from '../device-run.domain';
import { readStoredEntries } from './device-outbox.client';

const LONGEST_PIECE = 100_000;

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
      const { runs } = this.readDeviceRuns(transaction);
      return { deviceId, takenAt, savedAt, runs };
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
      const { runs, elsewhere } = toDeviceRuns({ device, server });
      const entries = readStoredEntries(transaction);
      const isSaveWaiting = entries.some(entry => isRunsSave(entry) && entry.refusal === null);

      if (isSaveWaiting || hasSameRuns(device, { runs, elsewhere })) {
        return { runs, elsewhere, isSaved: false };
      }

      transaction.delete(deviceRun).run();

      for (const run of elsewhere?.runs ?? runs) {
        transaction.insert(deviceRun).values({ id: run.runId, run }).run();
      }

      transaction
        .update(deviceRunningDevice)
        .set({ elsewhere: elsewhere === null ? null : toDeviceFields(elsewhere) })
        .run();
      return { runs, elsewhere, isSaved: true };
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
    return elsewhere === null
      ? { runs, elsewhere: null }
      : { runs: [], elsewhere: { ...elsewhere, runs } };
  }
}

function readDevice(transaction: DeviceTransaction) {
  const [device] = transaction.select().from(deviceRunningDevice).all();

  if (device === undefined) {
    throw new Error('The device database has no running device row');
  }

  return device;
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
  return toRunWithSource(run);
}

function hasSameRuns(device: DeviceRuns, followed: DeviceRuns): boolean {
  const areKept = followed.runs.every(run => device.runs.includes(run));
  const isSameCount = followed.runs.length === device.runs.length;
  return areKept && isSameCount && followed.elsewhere === device.elsewhere;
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
