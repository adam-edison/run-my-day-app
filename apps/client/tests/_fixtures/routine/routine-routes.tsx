import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import RoutineEditor from '../../../src/app/routines/[id]';
import Routines from '../../../src/app/routines/index';
import type { AppClients } from '../../../src/app.domain';
import { TasksScreen } from '../../../src/task/components/TasksScreen.screen';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function openRoutines(clients: AppClients, initialUrl = '/routines') {
  const Wrapper = createAppClientsWrapper(clients);

  await renderRouter(
    {
      _layout: () => (
        <Wrapper>
          <Stack screenOptions={{ headerShown: false }} />
        </Wrapper>
      ),
      index: TasksScreen,
      'routines/index': Routines,
      'routines/[id]': RoutineEditor,
    },
    { initialUrl }
  );
}
