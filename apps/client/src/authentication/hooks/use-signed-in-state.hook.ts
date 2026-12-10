import { useEffect, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useSignedInState() {
  const { authentication, rememberedSignIn } = useAppClients();
  const { subscribe, getSnapshot } = authentication.session;
  const sessionState = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (sessionState === 'signed-in') rememberedSignIn.save();
    if (sessionState === 'signed-out') rememberedSignIn.remove();
  }, [rememberedSignIn, sessionState]);

  const isSignedIn =
    sessionState === 'unconfirmed' ? rememberedSignIn.isSaved() : sessionState === 'signed-in';
  return { isSignedIn };
}
