import { useState } from 'react';

import { authenticationClient } from './authentication.client';
import { findRequestErrorMessage, UNREACHABLE_MESSAGE } from './authentication.request';
import { useAuthenticationSending } from './authentication-sending.context';
import { reloadAtSignIn } from './reload-at-sign-in.client';
import * as rememberedSignIn from './remembered-sign-in.client';

const signOutRequest = {
  send: (signal: AbortSignal) => authenticationClient.signOut({ fetchOptions: { signal } }),
  unreachableMessage: UNREACHABLE_MESSAGE,
};

export function useSignOut() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendSignOut(): Promise<void> {
    setErrorMessage(null);
    const requestErrorMessage = await findRequestErrorMessage(signOutRequest);

    if (requestErrorMessage !== null) {
      setErrorMessage(requestErrorMessage);
      return;
    }

    rememberedSignIn.remove();
    reloadAtSignIn();
  }

  function submitSignOut(): void {
    void sendOnce(sendSignOut);
  }

  return { errorMessage, isSending, submitSignOut };
}
