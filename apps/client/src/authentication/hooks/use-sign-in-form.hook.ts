import { createSignInStore } from '@run-my-day/core/sign-in';
import { useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useSignInForm() {
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');

  const { authentication, authenticationEffects } = useAppClients();
  const store = useMemo(
    () => createSignInStore(authentication, authenticationEffects),
    [authentication, authenticationEffects]
  );
  const state = useAuthenticationState(store);

  const credentials = { email, password };
  const errorMessage = toErrorMessage(state.failure, AUTHENTICATION_UNREACHABLE_MESSAGE);
  const isSending = state.phase === 'signingIn';

  return {
    credentials,
    errorMessage,
    isSending,
    changeEmail,
    changePassword,
    submit(): void {
      store.send({ type: 'submitted', credentials });
    },
  };
}
