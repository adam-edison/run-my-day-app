import { useSyncExternalStore } from 'react';

import type { AuthenticationScreenStore } from '../authentication.domain';

export function useAuthenticationState<
  State extends { unexpectedError: { error: unknown } | null },
>(store: AuthenticationScreenStore<State>): State {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  if (state.unexpectedError !== null) {
    throw state.unexpectedError.error;
  }

  return state;
}
