import { useRouter } from 'expo-router';
import { useState } from 'react';

import { type AuthenticationRequest, findRequestErrorMessage } from './authentication-request';
import { useAuthenticationSending } from './authentication-sending-context';
import { saveSignedInMark } from './signed-in-mark';

export function useAuthenticationRequest(request: AuthenticationRequest) {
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

    saveSignedInMark();
    router.replace('/');
  }

  return { errorMessage, setErrorMessage, isSending, sendFormOnce: () => sendOnce(sendForm) };
}
