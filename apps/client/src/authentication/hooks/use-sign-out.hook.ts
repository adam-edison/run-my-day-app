import { createSignOutMachine } from '@run-my-day/core/sign-out';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

export function useSignOut() {
  const { authentication, authenticationEffects } = useAppClients();
  const [machine] = useState(() => createSignOutMachine(authentication, authenticationEffects));
  const [snapshot, send] = useMachine(machine);
  const { failure, unexpectedError } = snapshot.context;

  if (unexpectedError !== null) {
    throw unexpectedError.error;
  }

  const errorMessage = toErrorMessage(failure, AUTHENTICATION_UNREACHABLE_MESSAGE);
  const isSending = snapshot.value === 'signingOut';

  function submit(): void {
    send({ type: 'submitted' });
  }

  return {
    errorMessage,
    isSending,
    submit,
  };
}
