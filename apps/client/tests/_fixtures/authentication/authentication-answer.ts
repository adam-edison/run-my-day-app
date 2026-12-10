import { act } from '@testing-library/react-native';

import type { PendingRequestMock } from './authentication.domain';

export function holdAuthenticationAnswer(mock: PendingRequestMock): () => Promise<void> {
  const answer = { data: null, error: null };
  let sendAnswer: () => void;
  const request = new Promise(resolve => {
    sendAnswer = () => resolve(answer);
  });
  mock.mockReturnValueOnce(request as never);

  async function answerRequest(): Promise<void> {
    await act(async () => sendAnswer());
  }

  return answerRequest;
}
