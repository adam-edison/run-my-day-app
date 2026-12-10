import { act } from '@testing-library/react-native';

import type { AuthenticationResult } from '../../../src/authentication/authentication.domain';

export function holdAuthenticationAnswer(
  mock: { mockReturnValueOnce(value: Promise<AuthenticationResult>): unknown },
  result: AuthenticationResult
): () => Promise<void> {
  const answer = Promise.withResolvers<AuthenticationResult>();
  mock.mockReturnValueOnce(answer.promise);

  async function answerRequest(): Promise<void> {
    await act(async () => answer.resolve(result));
  }

  return answerRequest;
}
