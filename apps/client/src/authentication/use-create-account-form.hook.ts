import { useState } from 'react';

import { useAppClients } from '../app.context';
import { UNREACHABLE_MESSAGE } from './authentication.request';
import { useAuthenticationForm } from './use-authentication-form.hook';

const LOST_ANSWER_MESSAGE = `${UNREACHABLE_MESSAGE}. Your account may already exist. Try again. If the email is already used, sign in instead.`;

export function useCreateAccountForm() {
  const { authentication } = useAppClients();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const requiredFields = { Name: name, Email: email, Password: password };

  function send(signal: AbortSignal) {
    return authentication.signUp({ name, email, password }, signal);
  }

  const request = { send, unreachableMessage: LOST_ANSWER_MESSAGE };
  const { submitForm, ...formState } = useAuthenticationForm(requiredFields, request);

  function submitSignUp(): void {
    void submitForm();
  }

  const fields = { name, setName, email, setEmail, password, setPassword };

  return { ...fields, ...formState, submitSignUp };
}
