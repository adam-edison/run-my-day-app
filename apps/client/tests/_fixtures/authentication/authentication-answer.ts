import { act } from '@testing-library/react-native';

import type { AuthenticationOutcome } from '../../../src/authentication/authentication.domain';

export function holdAuthenticationAnswer(
  mock: { mockReturnValueOnce(value: Promise<AuthenticationOutcome>): unknown },
  result: AuthenticationOutcome
): () => Promise<void> {
  const answer = Promise.withResolvers<AuthenticationOutcome>();
  mock.mockReturnValueOnce(answer.promise);

  async function answerRequest(): Promise<void> {
    await act(async () => answer.resolve(result));
  }

  return answerRequest;
}
