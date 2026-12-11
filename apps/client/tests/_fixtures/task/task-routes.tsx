import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import TaskEditor from '../../../src/app/tasks/[id]';
import type { AppClients } from '../../../src/app.domain';
import { TasksScreen } from '../../../src/task/components/TasksScreen.screen';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function openTasks(clients: AppClients, initialUrl = '/') {
  const Wrapper = createAppClientsWrapper(clients);

  await renderRouter(
    {
      _layout: () => (
        <Wrapper>
          <Stack screenOptions={{ headerShown: false }} />
        </Wrapper>
      ),
      index: TasksScreen,
      'tasks/[id]': TaskEditor,
    },
    { initialUrl }
  );
}
