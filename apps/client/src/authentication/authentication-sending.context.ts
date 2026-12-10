import { createContext, useContext } from 'react';

import type { SendingState } from '../form/form.domain';

export const AuthenticationSendingContext = createContext<SendingState | null>(null);

export function useAuthenticationSending(): SendingState {
  const sendingState = useContext(AuthenticationSendingContext);

  if (sendingState === null) {
    throw new Error('AuthenticationSendingProvider is missing');
  }

  return sendingState;
}
