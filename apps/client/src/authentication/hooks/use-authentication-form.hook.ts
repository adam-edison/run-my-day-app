import { useState } from 'react';

import { findEmptyFieldMessage } from '../../form/empty-field-message.validation';
import type { RequiredFields } from '../../form/form.domain';
import type { AuthenticationRequest } from '../authentication.domain';
import { useAuthenticationRequest } from './use-authentication-request.hook';

export function useAuthenticationForm(fields: RequiredFields, request: AuthenticationRequest) {
  const [unexpectedError, setUnexpectedError] = useState<Error | null>(null);
  const requestState = useAuthenticationRequest(request);
  const { errorMessage, setErrorMessage, isSending, sendFormOnce } = requestState;

  function submitForm(): void {
    const emptyFieldMessage = findEmptyFieldMessage(fields);

    if (emptyFieldMessage !== null) {
      setErrorMessage(emptyFieldMessage);
      return;
    }

    void sendFormOnce().catch((error: unknown) => {
      setUnexpectedError(
        error instanceof Error
          ? error
          : new Error('Authentication request failed', { cause: error })
      );
    });
  }

  if (unexpectedError) throw unexpectedError;

  return { errorMessage, isSending, submitForm };
}
