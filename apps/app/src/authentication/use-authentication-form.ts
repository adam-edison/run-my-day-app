import { findEmptyFieldMessage, type RequiredFields } from '../form/empty-field-message';
import type { AuthenticationResult } from './authentication-request';
import { useAuthenticationRequest } from './use-authentication-request';

export function useAuthenticationForm(
  fields: RequiredFields,
  sendRequest: () => Promise<AuthenticationResult>
) {
  const request = useAuthenticationRequest(sendRequest);
  const { errorMessage, setErrorMessage, isSending, sendFormOnce } = request;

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
