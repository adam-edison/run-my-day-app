import type { Due } from '@run-my-day/core/task';

import { toDeviceTask } from './device-entries';
import { toDeviceStep } from './device-routine';
import { openDeviceRun } from './device-run';
import { newYorkVersion } from './device-task-list';
import { emptyCopy } from './empty-copy';

export async function openDeviceWithExtraTask(taskId: string, due: Due) {
  const device = await openDeviceRun();
  const task = {
    ...toDeviceTask(taskId, 'Meditate'),
    steps: [toDeviceStep('Sit', 'ready')],
    due,
    extraCompletions: true,
  };
  device.store.replaceWithServerCopy({
    ...emptyCopy,
    tasks: [task],
    history: [newYorkVersion],
    loadedAt: '2026-12-17T08:00:00.000Z',
  });
  return device;
}
