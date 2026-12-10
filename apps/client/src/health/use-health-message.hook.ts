import { useEffect, useState } from 'react';

import { apiClient } from '../api/api.client';
import { sendApiRequest } from '../api/api.request';

const CHECKING_MESSAGE = 'Getting the server version';
const UNREACHABLE_MESSAGE = 'The server cannot be reached';

export function useHealthMessage(): string {
  const [message, setMessage] = useState(CHECKING_MESSAGE);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    void fetchHealthMessage(controller).then(message => {
      if (mounted) setMessage(message);
    });
    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  return message;
}

async function fetchHealthMessage(controller: AbortController): Promise<string> {
  try {
    const answer = await sendApiRequest(controller.signal, signal =>
      apiClient.health({}, { signal })
    );
    return `The server is running version ${answer.version}`;
  } catch {
    return UNREACHABLE_MESSAGE;
  }
}
