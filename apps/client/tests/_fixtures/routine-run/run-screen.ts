import { screen } from '@testing-library/react-native';
import type { Task } from '@run-my-day/core/task';

import type { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { getOnlyHostElement } from '../host-element';
import { createRoutineClients, toRoutine, toTask } from '../routine/routine-editor';
import { openTasks } from '../task/task-routes';

export async function openShowerRun(screenWakeLock: ScreenWakeLockFake): Promise<void> {
  const shower = toTask('shower', 'Shower', [5]);
  const { clients } = createRoutineClients(
    [toRoutine('morning', 'Morning routine', [shower])],
    [shower],
    { screenWakeLock }
  );
  await openTasks(clients, '/routines/morning/run');
  await screen.findByRole('button', { name: 'Done' });
}

export async function openMorningRun(task: Task) {
  const routine = toRoutine('morning', 'Morning routine', [task]);
  const { clients, taskApi } = createRoutineClients([routine], [task]);
  await openTasks(clients, '/routines/morning/run');
  await screen.findByRole('button', { name: 'Done' });
  return { taskApi };
}

export async function findKeepAwakeSwitch() {
  await screen.findByText(/may turn off during (the|this) run/);
  return getOnlyHostElement(node => node.props.accessibilityState?.checked !== undefined);
}

export async function isKeepAwakeOn(): Promise<boolean> {
  const keepAwake = await findKeepAwakeSwitch();
  return keepAwake.props.accessibilityState.checked;
}
