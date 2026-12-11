import { SignInFlow } from '@run-my-day/core/sign-in';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

export function useSignInForm() {
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');
  const { authentication, authenticationEffects } = useAppClients();
  const [flow] = useState(() => new SignInFlow(authentication, authenticationEffects));
  const state = useSyncExternalStore(flow.subscribe, flow.getState, flow.getState);

  useEffect(() => {
    flow.open();
    return () => flow.close();
  }, [flow]);

  if (state.type === 'crashed') {
    throw state.error;
  }

  const credentials = { email, password };
  const failure = state.type === 'editing' ? state.failure : null;
  const errorMessage = toErrorMessage(failure, AUTHENTICATION_UNREACHABLE_MESSAGE);
  const isSending = state.type === 'signingIn';

  return {
    credentials,
    errorMessage,
    isSending,
    changeEmail,
    changePassword,
    submit(): void {
      flow.submit(credentials);
    },
  };
}
