import { createCreateAccountMachine } from '@run-my-day/core/create-account';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { toCreateAccountMessages } from '../authentication.messages';
import { usePasswordStrength } from './use-password-strength.hook';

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
  const passwordScore = usePasswordStrength(password, [name, email]);

  if (unexpectedError !== null) {
    throw unexpectedError.error;
  }

  const account = { name, email, password };
  const { errorMessage, passwordHint, passwordError } = toCreateAccountMessages(password, failure);
  const isSending = snapshot.value === 'creatingAccount';

  return {
    account,
    errorMessage,
    passwordHint,
    passwordError,
    passwordScore,
    isSending,
    changeName,
    changeEmail,
    changePassword,
    submit(): void {
      send({ type: 'submitted', account });
    },
  };
}
