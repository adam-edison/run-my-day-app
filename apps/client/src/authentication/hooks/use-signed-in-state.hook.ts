import { useMemo, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import type { SessionState, SessionStateInterface } from '../authentication.domain';

export function useSignedInState(session: SessionStateInterface) {
  const { rememberedSignIn } = useAppClients();
  const { subscribe, getSnapshot } = useMemo(() => bindSessionState(session), [session]);
  const sessionState = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const isSignInRemembered = sessionState === 'unconfirmed' && rememberedSignIn.isSaved();
  const isSignedIn = isSessionSignedIn(sessionState, isSignInRemembered);
  const isExpired = sessionState === 'expired';
  const isSignedOut = sessionState === 'signed-out';

  return { isSignedIn, isExpired, isSignedOut };
}

function bindSessionState(
  session: SessionStateInterface
): Pick<SessionStateInterface, 'subscribe' | 'getSnapshot'> {
  return {
    subscribe: session.subscribe.bind(session),
    getSnapshot: session.getSnapshot.bind(session),
  };
}

function isSessionSignedIn(state: SessionState, isSignInRemembered: boolean): boolean {
  if (state === 'unconfirmed') {
    return isSignInRemembered;
  }

  return state === 'signed-in';
}
