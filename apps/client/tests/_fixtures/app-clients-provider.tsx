import type { PropsWithChildren, ReactElement } from 'react';

import type { AppClients } from '../../src/app.domain';
import { AppClientsContext } from '../../src/app.context';

export function createAppClientsWrapper(clients: AppClients) {
  function FakeAppLayout({ children }: PropsWithChildren): ReactElement {
    return <AppClientsContext value={clients}>{children}</AppClientsContext>;
  }

  return FakeAppLayout;
}
