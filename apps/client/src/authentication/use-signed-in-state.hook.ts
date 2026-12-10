import { useEffect } from 'react';

import type {
  SessionCheckError,
  SessionState,
  SessionValidityCheck,
  SignedInState,
} from './authentication.domain';
import { authenticationClient } from './authentication.client';
import * as rememberedSignIn from './remembered-sign-in.client';

const UNAUTHORIZED_STATUS = 401;

export function useSignedInState(): SignedInState {
  const session = authenticationClient.useSession();
  const sessionState = findSessionState(session);

  useEffect(() => updateRememberedSignIn(sessionState), [sessionState]);

  if (sessionState === 'unconfirmed') {
    return { isSignedIn: rememberedSignIn.isSaved() };
  }

  return { isSignedIn: sessionState === 'signed-in' };
}

function findSessionState({ data, isPending, error }: SessionValidityCheck): SessionState {
  if (error !== null) {
    return findFailedCheckState(error);
  }

  if (data !== null) {
    return 'signed-in';
  }

  if (isPending) {
    return 'unconfirmed';
  }

  return 'signed-out';
}

function findFailedCheckState(error: SessionCheckError): SessionState {
  if (error.status === UNAUTHORIZED_STATUS) {
    return 'signed-out';
  }

  return 'unconfirmed';
}

function updateRememberedSignIn(sessionState: SessionState): void {
  if (sessionState === 'signed-in') {
    rememberedSignIn.save();
  }

  if (sessionState === 'signed-out') {
    rememberedSignIn.remove();
  }
}
