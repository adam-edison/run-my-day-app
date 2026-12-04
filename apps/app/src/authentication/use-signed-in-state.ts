import { useEffect } from 'react';

import { authenticationClient } from './authentication-client';
import { hasSignedInMark, removeSignedInMark, saveSignedInMark } from './signed-in-mark';

type SessionState = 'signed-in' | 'signed-out' | 'unknown';

interface SessionCheck {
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

  useEffect(() => updateSignedInMark(sessionState), [sessionState]);

  if (sessionState === 'unknown') {
    return { isSignedIn: hasSignedInMark() };
  }

  return { isSignedIn: sessionState === 'signed-in' };
}

function findSessionState({ data, isPending, error }: SessionCheck): SessionState {
  if (error !== null) {
    return findFailedCheckState(error);
  }

  if (data !== null) {
    return 'signed-in';
  }

  if (isPending) {
    return 'unknown';
  }

  return 'signed-out';
}

function findFailedCheckState(error: { status?: number }): SessionState {
  if (error.status === UNAUTHORIZED_STATUS) {
    return 'signed-out';
  }

  return 'unknown';
}

function updateSignedInMark(sessionState: SessionState): void {
  if (sessionState === 'signed-in') {
    saveSignedInMark();
  }

  if (sessionState === 'signed-out') {
    removeSignedInMark();
  }
}
