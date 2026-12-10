import { useRouter } from 'expo-router';

import { useAppClients } from '../../app.context';
import { findEmptyFieldMessage, type RequiredFields } from '../../form/form.domain';
import type { AuthenticationRequest } from '../authentication.domain';
import { useAuthenticationRequest } from './use-authentication-request.hook';

export function useAuthenticationForm(
  fields: RequiredFields,
  request: Omit<AuthenticationRequest, 'onSuccess'>
) {
  const { rememberedSignIn } = useAppClients();
  const router = useRouter();
  const { errorMessage, setErrorMessage, isSending, submit } = useAuthenticationRequest({
    ...request,
    onSuccess() {
      rememberedSignIn.save();
      router.replace('/');
    },
  });

  function submitForm(): void {
    const emptyFieldMessage = findEmptyFieldMessage(fields);

    if (emptyFieldMessage !== null) {
      setErrorMessage(emptyFieldMessage);
      return;
    }

    submit();
  }

  return { errorMessage, isSending, submitForm };
}
