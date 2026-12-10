import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import type { AuthenticationRequest } from '../authentication.domain';
import { useAuthenticationSending } from '../authentication-sending.context';

export function useAuthenticationRequest(request: AuthenticationRequest) {
  const { rememberedSignIn } = useAppClients();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendForm(): Promise<void> {
    setErrorMessage(null);
    const result = await request.send();
    const requestErrorMessage =
      'serverUnreachable' in result ? request.unreachableMessage : result.errorMessage;

    if (requestErrorMessage !== null) {
      setErrorMessage(requestErrorMessage);
      return;
    }

    rememberedSignIn.save();
    router.replace('/');
  }

  function sendFormOnce(): Promise<void> {
    return sendOnce(sendForm);
  }

  return { errorMessage, setErrorMessage, isSending, sendFormOnce };
}
