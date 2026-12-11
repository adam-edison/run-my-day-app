import type { AuthenticationInterface } from '@run-my-day/core/authentication';

import { AuthenticationFake } from './authentication.fake';

export class HeldAuthenticationFake extends AuthenticationFake implements AuthenticationInterface {
  private answer = Promise.withResolvers<boolean>();

  releaseAnswers({ serverReachable = true } = {}): void {
    const answer = this.answer;
    this.answer = Promise.withResolvers<boolean>();
    answer.resolve(serverReachable);
  }

  protected override isServerReachable(): Promise<boolean> {
    return this.answer.promise;
  }
}
