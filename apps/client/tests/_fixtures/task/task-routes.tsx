import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import History from '../../../src/app/history/index';
import Home from '../../../src/app/index';
import Settings from '../../../src/app/settings';
import Tasks from '../../../src/app/tasks/index';
import TaskEditor from '../../../src/app/tasks/[id]';
import type { AppClients } from '../../../src/app.domain';
import { AppNavigation } from '../../../src/navigation/components/AppNavigation.component';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function openTasks(clients: AppClients, initialUrl = '/') {
  const Wrapper = createAppClientsWrapper(clients);

  await renderRouter(
    {
      _layout: () => (
        <Wrapper>
          <AppNavigation isShown>
            <Stack screenOptions={{ headerShown: false }} />
          </AppNavigation>
        </Wrapper>
      ),
      index: Home,
      'tasks/index': Tasks,
      'tasks/[id]': TaskEditor,
      settings: Settings,
      'history/index': History,
    },
    { initialUrl }
  );
}
