import type { PropsWithChildren, ReactElement } from 'react';

import type { AppClients } from '../../src/app-clients.domain';
import { AppClientsContext } from '../../src/app.context';

export function createAppClientsWrapper(clients: AppClients) {
  return function FakeAppLayout({ children }: PropsWithChildren): ReactElement {
    return <AppClientsContext value={clients}>{children}</AppClientsContext>;
  };
}
