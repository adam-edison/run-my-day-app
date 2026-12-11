import { startTransition, useActionState, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import { findEmptyLabels } from '../../form/form.domain';
import { useLeaveController } from '../../form/hooks/use-leave-controller.hook';
import type { SignInRequest, SignInResult } from '../authentication.domain';
import { AUTHENTICATION_UNREACHABLE_MESSAGE, toErrorMessage } from '../authentication.messages';

const NOT_SUBMITTED: SignInResult = { isSignedIn: false, failure: null };

export function useSignInForm() {
  const [email, changeEmail] = useState('');
  const [password, changePassword] = useState('');
  const [result, dispatchSignIn, isSending] = useActionState(signIn, NOT_SUBMITTED);
  const { authentication, authenticationEffects } = useAppClients();
  const sendingLock = useRef(false);
  const leaveController = useLeaveController();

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
      if (sendingLock.current) {
        return;
      }

      sendingLock.current = true;
      const { signal } = leaveController.current;
      const request = { credentials, authentication, effects: authenticationEffects, signal };

      startTransition(() => dispatchSignIn({ ...request, sendingLock }));
    },
  };
}

async function signIn(previous: SignInResult, request: SignInRequest): Promise<SignInResult> {
  try {
    return await attemptSignIn(previous, request);
  } catch (error) {
    return toCancelledResult(previous, request.signal, error);
  } finally {
    request.sendingLock.current = false;
  }
}

async function attemptSignIn(
  previous: SignInResult,
  request: SignInRequest
): Promise<SignInResult> {
  const { credentials, authentication, effects, signal } = request;

  if (previous.isSignedIn) {
    return previous;
  }

  const emptyLabels = findEmptyLabels({ Email: credentials.email, Password: credentials.password });

  if (emptyLabels.length > 0) {
    return { isSignedIn: false, failure: { kind: 'emptyFields', labels: emptyLabels } };
  }

  const outcome = await authentication.signIn(credentials, signal);

  if (outcome.kind !== 'succeeded') {
    return { isSignedIn: false, failure: outcome };
  }

  effects.afterSignIn();
  return { isSignedIn: true, failure: null };
}

function toCancelledResult(previous: SignInResult, signal: AbortSignal, error: unknown) {
  if (signal.aborted) {
    return previous;
  }

  throw error;
}
