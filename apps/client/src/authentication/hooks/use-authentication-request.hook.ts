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

  async function sendRequest(): Promise<void> {
    setErrorMessage(null);
    const result = await send();

    if ('serverUnreachable' in result) {
      setErrorMessage(unreachableMessage);
      return;
    }

    if (result.errorMessage !== null) {
      setErrorMessage(result.errorMessage);
      return;
    }

    onSuccess();
  }

  function recordFailure(error: unknown): void {
    if (error instanceof Error) {
      setFailure(error);
      return;
    }

    setFailure(new Error('Authentication request failed', { cause: error }));
  }

  function submit(): void {
    void sendOnce(sendRequest).catch(recordFailure);
  }

  if (failure !== null) {
    throw failure;
  }

  return { errorMessage, setErrorMessage, isSending, submit };
}
