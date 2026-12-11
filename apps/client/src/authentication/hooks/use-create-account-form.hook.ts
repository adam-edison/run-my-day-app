import { createCreateAccountMachine } from '@run-my-day/core/create-account';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { ACCOUNT_CREATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

export function useCreateAccountForm() {
  const [name, changeName] = useState('');
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');

  const { authentication, authenticationEffects } = useAppClients();
  const [machine] = useState(() =>
    createCreateAccountMachine(authentication, authenticationEffects)
  );
  const [snapshot, send] = useMachine(machine);
  const { failure, unexpectedError } = snapshot.context;

  if (unexpectedError !== null) {
    throw unexpectedError.error;
  }

  const account = { name, email, password };
  const errorMessage = toErrorMessage(failure, ACCOUNT_CREATION_UNREACHABLE_MESSAGE);
  const isSending = snapshot.value === 'creatingAccount';

  function submit(): void {
    send({ type: 'submitted', account });
  }

  return {
    account,
    errorMessage,
    isSending,
    changeName,
    changeEmail,
    changePassword,
    submit,
  };
}
