import { useEffect } from 'react';

import { authenticationClient } from './authentication-client';
import * as rememberedSignIn from './remembered-sign-in';

type SessionState = 'signed-in' | 'signed-out' | 'unconfirmed';

interface SessionValidityCheck {
  data: unknown;
  isPending: boolean;
  error: { status?: number } | null;
}

interface SignedInState {
  isSignedIn: boolean;
}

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

function findFailedCheckState(error: { status?: number }): SessionState {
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
