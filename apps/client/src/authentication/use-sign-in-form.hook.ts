import { useState } from 'react';

import { useAppClients } from '../app.context';
import { UNREACHABLE_MESSAGE } from './authentication.request';
import { useAuthenticationForm } from './use-authentication-form.hook';

export function useSignInForm() {
  const { authentication } = useAppClients();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };

  function send(signal: AbortSignal) {
    return authentication.signIn({ email, password }, signal);
  }

  const request = { send, unreachableMessage: UNREACHABLE_MESSAGE };
  const { submitForm, ...formState } = useAuthenticationForm(requiredFields, request);

  function submitSignIn(): void {
    void submitForm();
  }

  return { email, setEmail, password, setPassword, ...formState, submitSignIn };
}
