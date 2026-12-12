import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import Settings from '../../../src/app/settings';
import type { AppClients } from '../../../src/app.domain';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function openSettings(clients: AppClients) {
  const Wrapper = createAppClientsWrapper(clients);

  await renderRouter(
    {
      _layout: () => (
        <Wrapper>
          <Stack screenOptions={{ headerShown: false }} />
        </Wrapper>
      ),
      settings: Settings,
    },
    { initialUrl: '/settings' }
  );
}
