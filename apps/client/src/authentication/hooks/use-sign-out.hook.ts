import { toErrorMessage } from '../authentication.messages';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useSignOut() {
  const { store, state } = useAuthenticationState();

  const errorMessage = toErrorMessage(state.failure, 'signOut');
  const isSending = state.phase === 'sending';

  function submit(): void {
    store.send({ type: 'signOutSubmitted' });
  }

  return { errorMessage, isSending, submit };
}
