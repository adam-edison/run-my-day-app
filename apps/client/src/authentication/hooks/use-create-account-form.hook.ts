import { useState } from 'react';

import { SERVER_UNREACHABLE_MESSAGE } from '../../server-connection/server-connection.domain';
import type { AuthenticationInterface } from '../authentication.domain';
import { useAuthenticationForm } from './use-authentication-form.hook';

const LOST_ANSWER_MESSAGE = `${SERVER_UNREACHABLE_MESSAGE}. Your account may already exist. Try again. If the email is already used, sign in instead.`;

export function useCreateAccountForm(authentication: AuthenticationInterface) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Name: name, Email: email, Password: password };

  function send() {
    return authentication.signUp({ name, email, password });
  }

  const request = { send, unreachableMessage: LOST_ANSWER_MESSAGE };
  const form = useAuthenticationForm(requiredFields, request);

  return { name, setName, email, setEmail, password, setPassword, ...form };
}
