import { ErrorBoundary, Slot } from 'expo-router';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { AppClients } from '../../../src/app.domain';
import { UnsupportedBuildMessage } from '../../../src/app-update/components/UnsupportedBuildMessage.component';
import { ProtectedStack } from '../../../src/authentication/components/ProtectedStack.component';
import { createAppClientsWrapper, createProtectedAppWrapper } from '../app-clients-provider';
import { renderAppRoutes } from '../app-router';

export async function openAuthenticationForm(
  clients: AppClients,
  initialUrl: '/sign-in' | '/create-account'
): Promise<void> {
  const Wrapper = createAppClientsWrapper(clients);

  await renderAppRoutes(
    {
      _layout: {
        default: () => (
          <Wrapper>
            <Slot />
          </Wrapper>
        ),
        ErrorBoundary,
      },
      index: Home,
    },
    initialUrl
  );
}

export async function openProtectedApp(clients: AppClients, initialUrl = '/'): Promise<void> {
  const Wrapper = createProtectedAppWrapper(clients);

  await renderAppRoutes(
    {
      _layout: () => (
        <Wrapper>
          <ProtectedStack />
        </Wrapper>
      ),
      index: Home,
      'tasks/[id]/_layout': () => <Slot />,
      'tasks/[id]/index': () => <Text>Task editor screen</Text>,
      'tasks/views/[id]/plan': () => <Text>Plan screen</Text>,
      'blocks/[id]/plan': () => <Text>Plan screen</Text>,
      'sign-in': () => <Text>Sign-in screen</Text>,
      'create-account': () => <Text>Create account screen</Text>,
      'unsupported-build': UnsupportedBuildMessage,
    },
    initialUrl
  );
}

export async function openSignedInScreens(clients: AppClients, initialUrl: string): Promise<void> {
  const Wrapper = createProtectedAppWrapper(clients);

  await renderAppRoutes(
    {
      _layout: () => (
        <GestureHandlerRootView>
          <Wrapper>
            <ProtectedStack />
          </Wrapper>
        </GestureHandlerRootView>
      ),
    },
    initialUrl
  );
}

function Home() {
  return <Text>Home screen</Text>;
}
