import { act } from '@testing-library/react-native';
import type { Task } from '@run-my-day/core/task';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../device-data/device-database';
import { openSignedInApp, toMorningRoutine } from './signed-in-run';
import { passSeconds } from './timed-run';

export async function openOfflineApp(tasks: Task[], address: string): Promise<void> {
  const server = new DeviceServerFake({ tasks, routines: [toMorningRoutine(tasks)] });
  await openSignedInApp(await openDeviceDatabase(), server, address);
  await passSeconds(2);
  await act(async () => server.connectionEvents.change(false));
}
