import { createCreateAccountStore } from '@run-my-day/core/create-account';
import { useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { ACCOUNT_CREATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useCreateAccountForm() {
  const [name, changeName] = useState('');
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');

  const { authentication, authenticationEffects } = useAppClients();
  const store = useMemo(
    () => createCreateAccountStore(authentication, authenticationEffects),
    [authentication, authenticationEffects]
  );
  const state = useAuthenticationState(store);

  const account = { name, email, password };
  const errorMessage = toErrorMessage(state.failure, ACCOUNT_CREATION_UNREACHABLE_MESSAGE);
  const isSending = state.phase === 'creatingAccount';

  return {
    account,
    errorMessage,
    isSending,
    changeName,
    changeEmail,
    changePassword,
    submit(): void {
      store.send({ type: 'submitted', account });
    },
  };
}
