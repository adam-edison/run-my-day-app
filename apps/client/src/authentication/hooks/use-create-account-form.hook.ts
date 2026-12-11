import { createCreateAccountStore } from '@run-my-day/core/create-account';
import { useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { ACCOUNT_CREATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';
import { createCredentialFormActions } from './credential-form-actions';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useCreateAccountForm() {
  const { authentication, authenticationEffects } = useAppClients();
  const store = useMemo(
    () => createCreateAccountStore(authentication, authenticationEffects),
    [authentication, authenticationEffects]
  );
  const state = useAuthenticationState(store);

  const errorMessage =
    state.failure && toErrorMessage(state.failure, ACCOUNT_CREATION_UNREACHABLE_MESSAGE);
  const isSending = state.phase === 'creatingAccount';

  const credentialActions = createCredentialFormActions(store);

  return {
    ...credentialActions,
    account: { name: state.name, email: state.email, password: state.password },
    errorMessage,
    isSending,
    changeName(name: string): void {
      store.send({ type: 'fieldChanged', field: 'name', value: name });
    },
    submit(): void {
      store.send({ type: 'submitted' });
    },
  };
}
