import { useEffect, useState } from 'react';

import { apiClient } from '../api/api.client';

const CHECKING_MESSAGE = 'Getting the server version';
const UNREACHABLE_MESSAGE = 'The server cannot be reached';
const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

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
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MILLISECONDS);
  try {
    const answer = await Promise.race([
      apiClient.health({}, { signal: controller.signal }),
      new Promise<never>((_resolve, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('Request aborted')), {
          once: true,
        });
      }),
    ]);
    return `The server is running version ${answer.version}`;
  } catch {
    return UNREACHABLE_MESSAGE;
  } finally {
    clearTimeout(timeout);
  }
}
