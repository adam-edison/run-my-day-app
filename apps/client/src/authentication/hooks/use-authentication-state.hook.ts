import { useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useAuthenticationState() {
  const { authenticationStore: store } = useAppClients();
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  if (state.unexpectedError !== null) {
    throw state.unexpectedError.error;
  }

  return { store, state };
}
