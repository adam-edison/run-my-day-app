import { useEffect, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import type {
  RememberedSignInInterface,
  SessionCheckError,
  SessionState,
  SessionValidityCheck,
  SignedInState,
} from '../authentication.domain';

const UNAUTHORIZED_STATUS = 401;

export function useSignedInState(): SignedInState {
  const { authentication, rememberedSignIn } = useAppClients();
  const { subscribe, getSnapshot } = authentication.session;
  const session = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const sessionState = findSessionState(session);

  useEffect(
    () => updateRememberedSignIn(rememberedSignIn, sessionState),
    [rememberedSignIn, sessionState]
  );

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

function updateRememberedSignIn(
  rememberedSignIn: RememberedSignInInterface,
  sessionState: SessionState
): void {
  if (sessionState === 'signed-in') {
    rememberedSignIn.save();
  }

  if (sessionState === 'signed-out') {
    rememberedSignIn.remove();
  }
}
