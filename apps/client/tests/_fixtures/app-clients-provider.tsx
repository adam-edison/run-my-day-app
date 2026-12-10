import type { PropsWithChildren, ReactElement } from 'react';

import type { AppClients } from '../../src/app-clients.domain';
import { AppClientsContext } from '../../src/app.context';
import { AuthenticationSendingProvider } from '../../src/authentication/AuthenticationSendingProvider.component';

export function createAppClientsWrapper(clients: AppClients) {
  return function FakeAppLayout({ children }: PropsWithChildren): ReactElement {
    return (
      <AppClientsContext value={clients}>
        <AuthenticationSendingProvider>{children}</AuthenticationSendingProvider>
      </AppClientsContext>
    );
  };
}
