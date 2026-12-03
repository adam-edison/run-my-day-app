import { useRouter } from 'expo-router';
import { useState } from 'react';

import { type AuthenticationResult, findRequestErrorMessage } from './authentication-request';

interface AuthenticationForm {
  errorMessage: string | null;
  submitForm: () => Promise<void>;
}

export function useAuthenticationForm(
  sendRequest: () => Promise<AuthenticationResult>
): AuthenticationForm {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function submitForm(): Promise<void> {
    const request = sendRequest();
    const requestErrorMessage = await findRequestErrorMessage(request);
    setErrorMessage(requestErrorMessage);

    if (requestErrorMessage !== null) {
      return;
    }

    router.replace('/');
  }

  return { errorMessage, submitForm };
}
