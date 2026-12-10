import { useState } from 'react';

import { authenticationClient } from './authentication.client';
import { UNREACHABLE_MESSAGE } from './authentication.request';
import { useAuthenticationForm } from './use-authentication-form.hook';

export function useSignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };

  function send(signal: AbortSignal) {
    return authenticationClient.signIn.email({ email, password }, { signal });
  }

  const request = { send, unreachableMessage: UNREACHABLE_MESSAGE };
  const { submitForm, ...formState } = useAuthenticationForm(requiredFields, request);

  function submitSignIn(): void {
    void submitForm();
  }

  return { email, setEmail, password, setPassword, ...formState, submitSignIn };
}
