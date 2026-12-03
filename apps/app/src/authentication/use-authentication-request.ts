import { useRouter } from 'expo-router';
import { useState } from 'react';

import { type AuthenticationResult, findRequestErrorMessage } from './authentication-request';
import { useAuthenticationSending } from './authentication-sending-context';

export function useAuthenticationRequest(sendRequest: () => Promise<AuthenticationResult>) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendForm(): Promise<void> {
    setErrorMessage(null);
    const request = sendRequest();
    const requestErrorMessage = await findRequestErrorMessage(request);

    if (requestErrorMessage !== null) {
      setErrorMessage(requestErrorMessage);
      return;
    }

    router.replace('/');
  }

  return { errorMessage, setErrorMessage, isSending, sendFormOnce: () => sendOnce(sendForm) };
}
