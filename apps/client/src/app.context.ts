import { createContext, useContext } from 'react';

import type { AppClients } from './app-clients.domain';

export const AppClientsContext = createContext<AppClients | null>(null);

export function useAppClients(): AppClients {
  const clients = useContext(AppClientsContext);

  if (clients === null) {
    throw new Error('AppClientsContext provider is missing');
  }

  return clients;
}
