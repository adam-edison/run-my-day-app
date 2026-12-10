import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { UNREACHABLE_MESSAGE } from '../authentication.request';
import { useAuthenticationForm } from './use-authentication-form.hook';

export function useSignInForm() {
  const { authentication } = useAppClients();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Email: email, Password: password };

  function send() {
    return authentication.signIn({ email, password });
  }

  const request = { send, unreachableMessage: UNREACHABLE_MESSAGE };
  const { submitForm: submitSignIn, ...formState } = useAuthenticationForm(requiredFields, request);

  return { email, setEmail, password, setPassword, ...formState, submitSignIn };
}
