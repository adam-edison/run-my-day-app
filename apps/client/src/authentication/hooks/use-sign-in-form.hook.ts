import { useState } from 'react';

import type { AuthenticationInterface } from '../authentication.domain';
import { useAuthenticationForm } from './use-authentication-form.hook';

export function useSignInForm(authentication: AuthenticationInterface) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };

  function send() {
    return authentication.signIn({ email, password });
  }

  const form = useAuthenticationForm(requiredFields, { send });

  return { email, setEmail, password, setPassword, ...form };
}
