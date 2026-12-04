import { useState } from 'react';

import { authenticationClient } from './authentication-client';
import { UNREACHABLE_MESSAGE } from './authentication-request';
import { useAuthenticationForm } from './use-authentication-form';

export function useSignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };
  const send = () => authenticationClient.signIn.email({ email, password });
  const request = { send, unreachableMessage: UNREACHABLE_MESSAGE };
  const { submitForm, ...formState } = useAuthenticationForm(requiredFields, request);
  const submitSignIn = () => void submitForm();

  return { email, setEmail, password, setPassword, ...formState, submitSignIn };
}
