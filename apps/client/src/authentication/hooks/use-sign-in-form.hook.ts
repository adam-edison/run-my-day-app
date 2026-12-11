import { createSignInStore } from '@run-my-day/core/sign-in';
import { useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';
import { createCredentialFormActions } from './credential-form-actions';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useSignInForm() {
  const { authentication, authenticationEffects } = useAppClients();
  const store = useMemo(
    () => createSignInStore(authentication, authenticationEffects),
    [authentication, authenticationEffects]
  );
  const state = useAuthenticationState(store);

  const errorMessage =
    state.failure && toErrorMessage(state.failure, AUTHENTICATION_UNREACHABLE_MESSAGE);
  const isSending = state.phase === 'signingIn';

  const credentialActions = createCredentialFormActions(store);

  return {
    ...credentialActions,
    credentials: { email: state.email, password: state.password },
    errorMessage,
    isSending,
    submit(): void {
      store.send({ type: 'submitted' });
    },
  };
}
