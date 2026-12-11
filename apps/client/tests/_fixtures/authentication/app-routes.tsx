import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { RememberedSessionStateClient } from '../../../src/authentication/api/remembered-session-state.client';
import type { AppClients } from '../../../src/app.domain';
import { ProtectedStack } from '../../../src/authentication/components/ProtectedStack.component';
import { CreateAccountScreen } from '../../../src/authentication/components/CreateAccountScreen.screen';
import { SignInScreen } from '../../../src/authentication/components/SignInScreen.screen';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function openAuthenticationForm(
  clients: AppClients,
  initialUrl: '/sign-in' | '/create-account'
): Promise<void> {
  const Wrapper = createAppClientsWrapper(clients);

  await renderRouter(
    {
      _layout: () => (
        <Wrapper>
          <Slot />
        </Wrapper>
      ),
      index: Home,
      'sign-in': SignInScreen,
      'create-account': CreateAccountScreen,
    },
    { initialUrl }
  );
}

export async function openProtectedApp(clients: AppClients, initialUrl = '/'): Promise<void> {
  const { sessionState, rememberedSignIn } = clients;
  const rememberedSession = new RememberedSessionStateClient(sessionState, rememberedSignIn);
  const Wrapper = createAppClientsWrapper({ ...clients, sessionState: rememberedSession });

  await renderRouter(
    {
      _layout: () => (
        <Wrapper>
          <ProtectedStack />
        </Wrapper>
      ),
      index: Home,
      'sign-in': () => <Text>Sign-in screen</Text>,
      'create-account': () => <Text>Create account screen</Text>,
    },
    { initialUrl }
  );
}

function Home() {
  return <Text>Home screen</Text>;
}
