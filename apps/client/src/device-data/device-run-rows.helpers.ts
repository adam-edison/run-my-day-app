import {
  type BackgroundTask,
  type EventMemory,
  type SavedRun,
  type StoredRun,
  toCurrentBackgroundTask,
  toCurrentRun,
} from '@run-my-day/core/routine-run';
import { eq, sql } from 'drizzle-orm';

import type { DeviceTransaction } from './device-data.domain';
import {
  deviceBackgroundTasks,
  deviceEventMemory,
  deviceRun,
  deviceRunningDevice,
} from './device-data.schema';

const LONGEST_PIECE = 100_000;

const BACKGROUND_TASKS_ID = 1;

const EVENT_MEMORY_ID = 1;

export function readDevice(transaction: DeviceTransaction) {
  const [device] = transaction.select().from(deviceRunningDevice).all();

  if (device === undefined) {
    throw new Error('The device database has no running device row');
  }

  return device;
}

export function readTasks(transaction: DeviceTransaction): BackgroundTask[] {
  const saved = transaction.select().from(deviceBackgroundTasks).get();
  return (saved?.tasks ?? []).map(toCurrentBackgroundTask);
}

export function writeTasks(transaction: DeviceTransaction, tasks: BackgroundTask[]): void {
  transaction
    .insert(deviceBackgroundTasks)
    .values({ id: BACKGROUND_TASKS_ID, tasks })
    .onConflictDoUpdate({ target: deviceBackgroundTasks.id, set: { tasks } })
    .run();
}

export function readMemory(transaction: DeviceTransaction): EventMemory {
  const saved = transaction.select().from(deviceEventMemory).get();
  return saved?.memory ?? { blocks: [], toldEventIds: [] };
}

export function writeMemory(transaction: DeviceTransaction, memory: EventMemory): void {
  transaction
    .insert(deviceEventMemory)
    .values({ id: EVENT_MEMORY_ID, memory })
    .onConflictDoUpdate({ target: deviceEventMemory.id, set: { memory } })
    .run();
}

export function readRun(transaction: DeviceTransaction, id: string): SavedRun {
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
