import { screen } from '@testing-library/react-native';

import type { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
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
