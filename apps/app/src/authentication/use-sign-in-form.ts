import { useState } from 'react';

import { authenticationClient } from './authentication-client';
import { useAuthenticationForm } from './use-authentication-form';

export function useSignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const sendSignIn = () => authenticationClient.signIn.email({ email, password });
  const { errorMessage, submitForm } = useAuthenticationForm(sendSignIn);
  const submitSignIn = () => void submitForm();

  return { email, setEmail, password, setPassword, errorMessage, submitSignIn };
}
