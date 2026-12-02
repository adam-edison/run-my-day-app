import { useEffect, useState } from 'react';

import { apiClient } from '../api/api-client';

const CHECKING_MESSAGE = 'Checking the server';
const UNREACHABLE_MESSAGE = 'The server cannot be reached';

export function useHealthMessage(): string {
  const [message, setMessage] = useState(CHECKING_MESSAGE);

  useEffect(() => {
    fetchHealthMessage().then(setMessage, () => setMessage(UNREACHABLE_MESSAGE));
  }, []);

  return message;
}

async function fetchHealthMessage(): Promise<string> {
  const { version } = await apiClient.health({});
  return `The server is running version ${version}`;
}
