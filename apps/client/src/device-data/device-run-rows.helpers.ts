import type { BackgroundTask, EventMemory } from '@run-my-day/core/routine-run';

import type { DeviceTransaction } from './device-data.domain';
import {
  deviceBackgroundTasks,
  deviceEventMemory,
  deviceRunningDevice,
} from './device-data.schema';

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
  return saved?.tasks ?? [];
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
