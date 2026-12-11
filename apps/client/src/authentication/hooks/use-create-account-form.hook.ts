import { toErrorMessage } from '../authentication.messages';
import { useAuthenticationState } from './use-authentication-state.hook';

export function useCreateAccountForm() {
  const { store, state } = useAuthenticationState();

  const errorMessage = toErrorMessage(state.failure, 'signUp');
  const isSending = state.phase === 'sending';

  function changeName(name: string): void {
    store.send({ type: 'accountFieldChanged', field: 'name', value: name });
  }

  function changeEmail(email: string): void {
    store.send({ type: 'accountFieldChanged', field: 'email', value: email });
  }

  function changePassword(password: string): void {
    store.send({ type: 'accountFieldChanged', field: 'password', value: password });
  }

  function submit(): void {
    store.send({ type: 'accountSubmitted' });
  }

  return {
    account: state.account,
    errorMessage,
    isSending,
    changeName,
    changeEmail,
    changePassword,
    submit,
  };
}
