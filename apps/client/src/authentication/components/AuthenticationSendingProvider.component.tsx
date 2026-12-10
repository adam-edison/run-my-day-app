import { useSendingState } from '../../form/hooks/use-sending-state.hook';
import type { AuthenticationSendingProviderProps } from '../authentication.domain';
import { AuthenticationSendingContext } from '../authentication-sending.context';

export function AuthenticationSendingProvider({ children }: AuthenticationSendingProviderProps) {
  const sendingState = useSendingState();

  return (
    <AuthenticationSendingContext value={sendingState}>{children}</AuthenticationSendingContext>
  );
}
