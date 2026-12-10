import { act } from '@testing-library/react-native';

import type { AuthenticationResult } from '../../../src/authentication/authentication.domain';

export function holdAuthenticationAnswer(mock: {
  mockReturnValueOnce(value: Promise<AuthenticationResult>): unknown;
}): () => Promise<void> {
  let sendAnswer: () => void;
  const request = new Promise<AuthenticationResult>(resolve => {
    sendAnswer = () => resolve({ error: null });
  });
  mock.mockReturnValueOnce(request);

  async function answerRequest(): Promise<void> {
    await act(async () => sendAnswer());
  }

  return answerRequest;
}
