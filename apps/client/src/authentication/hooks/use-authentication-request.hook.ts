import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import type { AuthenticationRequest } from '../authentication.domain';
import { findRequestErrorMessage } from '../authentication.request';
import { useAuthenticationSending } from '../authentication-sending.context';

export function useAuthenticationRequest(request: AuthenticationRequest) {
  const { rememberedSignIn } = useAppClients();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendForm(): Promise<void> {
    setErrorMessage(null);
    const requestErrorMessage = await findRequestErrorMessage(request);

    if (requestErrorMessage !== null) {
      setErrorMessage(requestErrorMessage);
      return;
    }

    rememberedSignIn.save();
    router.replace('/');
  }

  return { errorMessage, setErrorMessage, isSending, sendFormOnce: () => sendOnce(sendForm) };
}
