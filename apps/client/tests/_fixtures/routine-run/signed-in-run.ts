import { screen } from '@testing-library/react-native';
import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

import { ClockClient } from '../../../src/clock/api/clock.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import type { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createDeviceAppClients } from '../device-data/device-app-clients';
import { toRoutine } from '../routine/routine-editor';
import { toOneStepTask } from '../task/one-step-task';

export const morningId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

export function toRunnableTask(number: number, title: string): Task {
  return toOneStepTask(`5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c1${number}`, title, 'ready');
}

export function toOneMinuteTask(number: number, title: string): Task {
  const task = toRunnableTask(number, title);
  return { ...task, steps: task.steps.map(step => ({ ...step, estimateSeconds: 60 })) };
}

export function toMorningRoutine(tasks: Task[]): Routine {
  return toRoutine(morningId, 'Morning routine', tasks);
}

export async function openSignedInApp(
  database: DeviceDatabase,
  server: DeviceServerFake,
  address: string
): Promise<void> {
  const clients = createDeviceAppClients(database, server, new ClockClient());
  await openSignedInScreens(clients, address);
}

export async function openSignedInRun(
  database: DeviceDatabase,
  server: DeviceServerFake
): Promise<void> {
  await openSignedInApp(database, server, `/routines/${morningId}/run`);
  await screen.findByLabelText('Current step');
}
