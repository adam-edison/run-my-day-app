import { findEmptyFieldMessage, type RequiredFields } from '../form/empty-field-message';
import type { AuthenticationRequest } from './authentication-request';
import { useAuthenticationRequest } from './use-authentication-request';

export function useAuthenticationForm(fields: RequiredFields, request: AuthenticationRequest) {
  const requestState = useAuthenticationRequest(request);
  const { errorMessage, setErrorMessage, isSending, sendFormOnce } = requestState;

  async function submitForm(): Promise<void> {
    const emptyFieldMessage = findEmptyFieldMessage(fields);

    if (emptyFieldMessage !== null) {
      setErrorMessage(emptyFieldMessage);
      return;
    }

    await sendFormOnce();
  }

  return { errorMessage, isSending, submitForm };
}
