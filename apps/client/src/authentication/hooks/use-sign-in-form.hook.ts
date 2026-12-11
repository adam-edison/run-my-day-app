import { startTransition, useActionState, useState } from 'react';

import { useAppClients } from '../../app.context';
import { findEmptyLabels } from '../../form/form.domain';
import type { SignInRequest, SignInResult } from '../authentication.domain';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

const NOT_SUBMITTED: SignInResult = { isSignedIn: false, failure: null };

export function useSignInForm() {
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');
  const [result, dispatchSignIn, isSending] = useActionState(signIn, NOT_SUBMITTED);
  const { authentication, authenticationEffects } = useAppClients();

  const credentials = { email, password };
  const shownFailure = isSending ? null : result.failure;
  const errorMessage = toErrorMessage(shownFailure, AUTHENTICATION_UNREACHABLE_MESSAGE);

  return {
    credentials,
    errorMessage,
    isSending,
    changeEmail,
    changePassword,
    submit(): void {
      const request = { credentials, authentication, effects: authenticationEffects };

      startTransition(() => dispatchSignIn(request));
    },
  };
}

async function signIn(previous: SignInResult, request: SignInRequest): Promise<SignInResult> {
  const { credentials, authentication, effects } = request;

  if (previous.isSignedIn) {
    return previous;
  }

  const emptyLabels = findEmptyLabels({ Email: credentials.email, Password: credentials.password });

  if (emptyLabels.length > 0) {
    return { isSignedIn: false, failure: { kind: 'emptyFields', labels: emptyLabels } };
  }

  const outcome = await authentication.signIn(credentials);

  if (outcome.kind !== 'succeeded') {
    return { isSignedIn: false, failure: outcome };
  }

  effects.afterSignIn();
  return { isSignedIn: true, failure: null };
}
