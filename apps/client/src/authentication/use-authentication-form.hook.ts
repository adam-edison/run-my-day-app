import { findEmptyFieldMessage } from '../form/empty-field-message.validation';
import type { RequiredFields } from '../form/form.domain';
import type { AuthenticationRequest } from './authentication.domain';
import { useAuthenticationRequest } from './use-authentication-request.hook';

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
