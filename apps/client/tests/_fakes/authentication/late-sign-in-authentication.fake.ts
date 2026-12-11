import type { AuthenticationOutcome, SignInCredentials } from '@run-my-day/core/authentication';

import { AuthenticationFake } from './authentication.fake';

export class LateSignInAuthenticationFake extends AuthenticationFake {
  private readonly answer = Promise.withResolvers<AuthenticationOutcome>();

  override async signIn(
    credentials: SignInCredentials,
    signal?: AbortSignal
  ): Promise<AuthenticationOutcome> {
    this.signInRequests.push({ credentials, signal });
    return this.answer.promise;
  }

  releaseSuccess(): void {
    this.answer.resolve({ type: 'succeeded' });
  }
}
