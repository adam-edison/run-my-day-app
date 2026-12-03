import { createContext, useContext } from 'react';

import type { SendingState } from '../form/use-sending-state';

export const AuthenticationSendingContext = createContext<SendingState | null>(null);

export function useAuthenticationSending(): SendingState {
  const sendingState = useContext(AuthenticationSendingContext);

  if (sendingState === null) {
    throw new Error('AuthenticationSendingProvider is missing');
  }

  return sendingState;
}
