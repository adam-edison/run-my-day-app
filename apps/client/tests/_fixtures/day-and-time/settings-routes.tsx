import { Stack } from 'expo-router';

import type { AppClients } from '../../../src/app.domain';
import { createAppClientsWrapper } from '../app-clients-provider';
import { renderAppRoutes } from '../app-router';

export async function openSettings(clients: AppClients, address = '/settings') {
  const Wrapper = createAppClientsWrapper(clients);

  await renderAppRoutes(
    {
      _layout: () => (
        <Wrapper>
          <Stack screenOptions={{ headerShown: false }} />
        </Wrapper>
      ),
    },
    address
  );
}
