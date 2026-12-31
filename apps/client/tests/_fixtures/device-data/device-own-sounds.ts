import type { OwnSound } from '@run-my-day/core/own-sound';
import type { StartSound, Task } from '@run-my-day/core/task';

import { DeviceOwnSoundClient } from '../../../src/device-data/api/device-own-sound.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import type { DeviceDataEvent } from '../../../src/device-data/device-data-event.domain';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { toOneStepTask } from '../task/one-step-task';
import { emptyCopy } from './empty-copy';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceOwnSounds(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const events: DeviceDataEvent[] = [];
  deviceData.subscribe(event => events.push(event));
  const deviceLoader = createOpenDeviceLoader(deviceData, () => deviceData.notify('changeQueued'));
  const clock = new ClockClientFake(new Date('2026-12-31T08:00:00.000Z'));
  const ids = new IdClientFake();
  const client = new DeviceOwnSoundClient({ deviceData, deviceLoader, ids, clock });
  return {
    client,
    outbox,
    events,
    readStartSounds: () =>
      store.readTasks().map(({ steps }) => steps.map(step => step.startSounds)),
    receiveCopy: (ownSounds: OwnSound[], tasks: Task[] = []) =>
      store.replaceWithServerCopy({
        ...emptyCopy,
        ownSounds,
        tasks,
        loadedAt: '2026-12-31T08:00:00.000Z',
      }),
  };
}

export function toSoundingTask(startSounds: StartSound[][]): Task {
  const task = toOneStepTask('workout', 'Workout', 'ready');
  const steps = startSounds.flatMap((sounds, index) =>
    task.steps.map(step => ({ ...step, id: `step-${index}`, startSounds: sounds }))
  );
  return { ...task, steps };
}
