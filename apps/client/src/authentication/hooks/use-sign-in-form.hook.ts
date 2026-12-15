import type { SignInEffects } from '@run-my-day/core/authentication';
import { createSignInMachine } from '@run-my-day/core/sign-in';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

export function useSignInForm(effects: SignInEffects) {
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');

  const { authentication } = useAppClients();
  const [machine] = useState(() => createSignInMachine(authentication, effects));
  const [snapshot, send] = useMachine(machine);
  const { failure, unexpectedError } = snapshot.context;

  if (unexpectedError !== null) {
    throw unexpectedError.error;
  }

  const credentials = { email, password };
  const errorMessage = toErrorMessage(failure, AUTHENTICATION_UNREACHABLE_MESSAGE);
  const isSending = snapshot.value === 'signingIn';

  return {
    credentials,
    errorMessage,
    isSending,
    changeEmail,
    changePassword,
    submit(): void {
      send({ type: 'submitted', credentials });
    },
  };
}
