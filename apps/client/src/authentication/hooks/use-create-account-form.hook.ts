import { createCreateAccountMachine } from '@run-my-day/core/create-account';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { toCreateAccountMessages } from '../authentication.messages';
import { useLinkedInvitationCode } from './use-linked-invitation-code.hook';
import { usePasswordStrength } from './use-password-strength.hook';

export function useCreateAccountForm() {
  const linkedCode = useLinkedInvitationCode();
  const [name, changeName] = useState('');
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');
  const [invitationCode, changeInvitationCode] = useState(linkedCode);

  const { authentication, signUpRulesApi, authenticationEffects } = useAppClients();
  const [machine] = useState(() =>
    createCreateAccountMachine(authentication, signUpRulesApi, authenticationEffects)
  );
  const [snapshot, send] = useMachine(machine);
  const { needsInvitationCode, failure, unexpectedError } = snapshot.context;
  const passwordScore = usePasswordStrength(password, [name, email]);

  if (unexpectedError !== null) {
    throw unexpectedError.error;
  }

  const account = { name, email, password, invitationCode };
  const { errorMessage, passwordHint, passwordError } = toCreateAccountMessages(password, failure);
  const isSending = snapshot.value === 'creatingAccount';

  return {
    account,
    needsInvitationCode,
    errorMessage,
    passwordHint,
    passwordError,
    passwordScore,
    isSending,
    changeName,
    changeEmail,
    changePassword,
    changeInvitationCode,
    submit(): void {
      send({ type: 'submitted', account });
    },
  };
}
