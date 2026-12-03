import { useState } from 'react';

import { authenticationClient } from './authentication-client';
import { useAuthenticationForm } from './use-authentication-form';

export function useSignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };
  const sendSignIn = () => authenticationClient.signIn.email({ email, password });
  const { submitForm, ...formState } = useAuthenticationForm(requiredFields, sendSignIn);
  const submitSignIn = () => void submitForm();

  return { email, setEmail, password, setPassword, ...formState, submitSignIn };
}
