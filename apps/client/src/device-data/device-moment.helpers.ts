import type { DeviceMoment } from '@run-my-day/core/sync';
import { toDoneMoment } from '@run-my-day/core/task';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { DeviceStoreInterface, TaskValuesMoment } from './device-data.domain';

export function readProgressMoment(
  store: DeviceStoreInterface,
  clock: ClockClientInterface,
  doneAt?: string
): DeviceMoment {
  const { versions, now } = readTaskMoment(store, clock);
  return { history: versions, now: toDoneMoment({ doneAt }, now) };
}

export function readTaskMoment(
  store: DeviceStoreInterface,
  clock: ClockClientInterface
): Pick<TaskValuesMoment, 'versions' | 'now'> {
  return { versions: store.readHistory(), now: clock.now().toISOString() };
}
