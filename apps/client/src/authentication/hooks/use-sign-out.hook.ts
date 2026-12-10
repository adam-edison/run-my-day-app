import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { UNREACHABLE_MESSAGE } from '../authentication.domain';
import { useAuthenticationSending } from '../authentication-sending.context';

export function useSignOut() {
  const { authentication, rememberedSignIn, signInReload } = useAppClients();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendSignOut(): Promise<void> {
    setErrorMessage(null);
    const result = await authentication.signOut();
    const requestErrorMessage =
      'serverUnreachable' in result ? UNREACHABLE_MESSAGE : result.errorMessage;

    if (requestErrorMessage !== null) {
      setErrorMessage(requestErrorMessage);
      return;
    }

    rememberedSignIn.remove();
    signInReload.reloadSignIn();
  }

  function submitSignOut(): void {
    void sendOnce(sendSignOut);
  }

  return { errorMessage, isSending, submitSignOut };
}
