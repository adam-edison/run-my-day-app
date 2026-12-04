import type { ReactNode } from 'react';

import { useSendingState } from '../form/use-sending-state';
import { AuthenticationSendingContext } from './authentication-sending-context';

interface AuthenticationSendingProviderProps {
  children: ReactNode;
}

export function AuthenticationSendingProvider({ children }: AuthenticationSendingProviderProps) {
  const sendingState = useSendingState();

  return (
    <AuthenticationSendingContext value={sendingState}>{children}</AuthenticationSendingContext>
  );
}
