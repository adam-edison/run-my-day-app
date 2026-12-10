import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import type { SessionStateInterface } from '../authentication.domain';

export function useSignedInState(session: SessionStateInterface) {
  const { rememberedSignIn } = useAppClients();

  function bindSessionState() {
    return {
      subscribe: session.subscribe.bind(session),
      getSnapshot: session.getSnapshot.bind(session),
    };
  }

  const { subscribe, getSnapshot } = useMemo(bindSessionState, [session]);
  const sessionState = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  function rememberSession(): void {
    if (sessionState === 'signed-in') {
      rememberedSignIn.save();
    }
    if (sessionState === 'signed-out') {
      rememberedSignIn.remove();
    }
  }

  useEffect(rememberSession, [rememberedSignIn, sessionState]);

  const isSignedIn =
    sessionState === 'unconfirmed' ? rememberedSignIn.isSaved() : sessionState === 'signed-in';
  return { isSignedIn };
}
