import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { AppClients } from '../../../src/app.domain';
import { AppNavigation } from '../../../src/navigation/components/AppNavigation.component';
import { pageStackRouter } from '../../../src/navigation/page-stack-router';
import { createAppClientsWrapper } from '../app-clients-provider';
import { renderAppRoutes } from '../app-router';

export async function openTasks(clients: AppClients, initialUrl = '/tasks') {
  const Wrapper = createAppClientsWrapper(clients);

  await renderAppRoutes(
    {
      _layout: () => (
        <GestureHandlerRootView>
          <Wrapper>
            <AppNavigation isShown>
              <Stack UNSTABLE_router={pageStackRouter} screenOptions={{ headerShown: false }} />
            </AppNavigation>
          </Wrapper>
        </GestureHandlerRootView>
      ),
    },
    initialUrl
  );
}
