import { useState } from 'react';

import { authenticationClient } from './authentication-client';
import { useAuthenticationForm } from './use-authentication-form';

export function useCreateAccountForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const sendSignUp = () => authenticationClient.signUp.email({ name, email, password });
  const { errorMessage, submitForm } = useAuthenticationForm(sendSignUp);
  const submitSignUp = () => void submitForm();
  const fields = { name, setName, email, setEmail, password, setPassword };

  return { ...fields, errorMessage, submitSignUp };
}
