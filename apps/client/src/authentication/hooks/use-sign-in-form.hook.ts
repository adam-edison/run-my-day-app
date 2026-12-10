import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAuthenticationForm } from './use-authentication-form.hook';

export function useSignInForm() {
  const { authentication } = useAppClients();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };

  function send() {
    return authentication.signIn({ email, password });
  }

  const form = useAuthenticationForm(requiredFields, { send });

  return { email, setEmail, password, setPassword, ...form };
}
