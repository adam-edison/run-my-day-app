import { screen, userEvent } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { createRoutineClients, toRoutine, toTask } from '../routine/routine-editor';
import { openTasks } from '../task/task-routes';

const shower = toTask('shower', 'Shower', [10]);
const morning = toRoutine('morning', 'Morning routine', [shower]);

export async function openMusicPage(
  settings: Partial<typeof morning> = {},
  fakes: Parameters<typeof createRoutineClients>[2] = {}
) {
  const routine = { ...morning, ...settings };
  const { clients, routineApi } = createRoutineClients([routine], [shower], fakes);
  await openTasks(clients, '/routines/morning');
  await testRouter.push('/routines/morning/music');
  await screen.findByText('During announcements');
  return { routineApi, user: userEvent.setup() };
}
