import { toErrorMessage } from '../authentication.messages';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useSignInForm() {
  const { store, state } = useAuthenticationState();

  const errorMessage = toErrorMessage(state.failure, 'signIn');
  const isSending = state.phase === 'sending';

  function changeEmail(email: string): void {
    store.send({ type: 'signInFieldChanged', field: 'email', value: email });
  }

  function changePassword(password: string): void {
    store.send({ type: 'signInFieldChanged', field: 'password', value: password });
  }

  function submit(): void {
    store.send({ type: 'signInSubmitted' });
  }

  return {
    credentials: state.signIn,
    errorMessage,
    isSending,
    changeEmail,
    changePassword,
    submit,
  };
}
