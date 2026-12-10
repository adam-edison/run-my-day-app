import { useState } from 'react';

import { useAppClients } from '../app.context';
import { findRequestErrorMessage, UNREACHABLE_MESSAGE } from './authentication.request';
import { useAuthenticationSending } from './authentication-sending.context';

export function useSignOut() {
  const { authentication, rememberedSignIn, signInReload } = useAppClients();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendSignOut(): Promise<void> {
    setErrorMessage(null);
    const requestErrorMessage = await findRequestErrorMessage({
      send: signal => authentication.signOut(signal),
      unreachableMessage: UNREACHABLE_MESSAGE,
    });

    if (requestErrorMessage !== null) {
      setErrorMessage(requestErrorMessage);
      return;
    }

    rememberedSignIn.remove();
    signInReload.reloadAtSignIn();
  }

  function submitSignOut(): void {
    void sendOnce(sendSignOut);
  }

  return { errorMessage, isSending, submitSignOut };
}
