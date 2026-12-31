import type { DeviceMoment } from '@run-my-day/core/sync';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { DeviceStoreInterface, TaskValuesMoment } from './device-data.domain';

export function readDeviceMoment(
  store: DeviceStoreInterface,
  clock: ClockClientInterface
): DeviceMoment {
  const { versions, now } = readTaskMoment(store, clock);
  return { history: versions, now };
}

export function readTaskMoment(
  store: DeviceStoreInterface,
  clock: ClockClientInterface
): Pick<TaskValuesMoment, 'versions' | 'now'> {
  return { versions: store.readHistory(), now: clock.now().toISOString() };
}
