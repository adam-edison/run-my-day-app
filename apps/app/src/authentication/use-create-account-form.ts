import { useState } from 'react';

import { authenticationClient } from './authentication-client';
import { UNREACHABLE_MESSAGE } from './authentication-request';
import { useAuthenticationForm } from './use-authentication-form';

const LOST_ANSWER_MESSAGE = `${UNREACHABLE_MESSAGE}. Your account may already exist. Try again. If the email is already used, sign in instead.`;

export function useCreateAccountForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Name: name, Email: email, Password: password };
  const send = () => authenticationClient.signUp.email({ name, email, password });
  const request = { send, unreachableMessage: LOST_ANSWER_MESSAGE };
  const { submitForm, ...formState } = useAuthenticationForm(requiredFields, request);
  const submitSignUp = () => void submitForm();
  const fields = { name, setName, email, setEmail, password, setPassword };

  return { ...fields, ...formState, submitSignUp };
}
