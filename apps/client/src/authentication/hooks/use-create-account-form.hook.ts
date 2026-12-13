import { createCreateAccountMachine } from '@run-my-day/core/create-account';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { ACCOUNT_CREATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

export function useCreateAccountForm() {
  const [name, changeName] = useState('');
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');

  const { authentication, authenticationEffects, dayAndTimeApi, deviceTimeZone } = useAppClients();
  const [machine] = useState(() => {
    const settingsClients = { dayAndTimeApi, deviceTimeZone: deviceTimeZone.readTimeZone() };
    return createCreateAccountMachine(authentication, authenticationEffects, settingsClients);
  });
  const [snapshot, send] = useMachine(machine);
  const { failure, unexpectedError } = snapshot.context;

  if (unexpectedError !== null) {
    throw unexpectedError.error;
  }

  const account = { name, email, password };
  const errorMessage = toErrorMessage(failure, ACCOUNT_CREATION_UNREACHABLE_MESSAGE);
  const isSending = snapshot.value === 'creatingAccount';

  return {
    account,
    errorMessage,
    isSending,
    changeName,
    changeEmail,
    changePassword,
    submit(): void {
      send({ type: 'submitted', account });
    },
  };
}
