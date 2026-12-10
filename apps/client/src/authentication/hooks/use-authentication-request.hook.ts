import { useState } from 'react';

import { SERVER_UNREACHABLE_MESSAGE } from '../../server-connection/server-connection.domain';
import type { AuthenticationRequest } from '../authentication.domain';
import { useAuthenticationSending } from '../authentication-sending.context';

export function useAuthenticationRequest({
  send,
  onSuccess,
  unreachableMessage = SERVER_UNREACHABLE_MESSAGE,
}: AuthenticationRequest) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  function submit(): void {
    void sendOnce(async function sendRequest() {
      setErrorMessage(null);
      const result = await send();
      const message = 'serverUnreachable' in result ? unreachableMessage : result.errorMessage;

      if (message !== null) {
        setErrorMessage(message);
        return;
      }

      onSuccess();
    }).catch((error: unknown) => {
      const failure =
        error instanceof Error
          ? error
          : new Error('Authentication request failed', { cause: error });
      setFailure(failure);
    });
  }

  if (failure !== null) throw failure;

  return { errorMessage, setErrorMessage, isSending, submit };
}
