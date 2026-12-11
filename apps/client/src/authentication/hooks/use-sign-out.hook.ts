import { createSignOutStore } from '@run-my-day/core/sign-out';
import { useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useSignOut() {
  const { authentication, authenticationEffects } = useAppClients();
  const store = useMemo(
    () => createSignOutStore(authentication, authenticationEffects),
    [authentication, authenticationEffects]
  );
  const state = useAuthenticationState(store);

  const errorMessage =
    state.failure && toErrorMessage(state.failure, AUTHENTICATION_UNREACHABLE_MESSAGE);
  const isSending = state.phase === 'signingOut';

  return {
    errorMessage,
    isSending,
    submit(): void {
      store.send({ type: 'submitted' });
    },
  };
}
