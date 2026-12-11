import { useState } from 'react';

import { SERVER_UNREACHABLE_MESSAGE } from '../../server-connection/server-connection.domain';
import type { AuthenticationRequest, RefusalReason } from '../authentication.domain';
import { useAuthenticationSending } from '../authentication-sending.context';

const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  wrongCredentials: 'The email or password is wrong.',
  accountExists: 'An account with this email already exists.',
  other: 'The server could not complete the request.',
};

export function useAuthenticationRequest({
  send,
  onSuccess,
  unreachableMessage = `${SERVER_UNREACHABLE_MESSAGE}.`,
}: AuthenticationRequest) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const { isSending, sendOnce } = useAuthenticationSending();

  async function sendRequest(): Promise<void> {
    setErrorMessage(null);
    const outcome = await send();

    if (outcome.kind === 'serverUnreachable') {
      setErrorMessage(unreachableMessage);
      return;
    }

    if (outcome.kind === 'refused') {
      setErrorMessage(REFUSAL_MESSAGES[outcome.reason]);
      return;
    }

    onSuccess();
  }

  function recordFailure(error: unknown): void {
    setFailure({ error });
  }

  function submit(): void {
    void sendOnce(sendRequest).catch(recordFailure);
  }

  if (failure !== null) {
    throw failure.error;
  }

  return { errorMessage, setErrorMessage, isSending, submit };
}
