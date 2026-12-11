import type {
  AuthenticationInterface,
  AuthenticationOutcome,
} from '@run-my-day/core/authentication';

import { AuthenticationFake } from './authentication.fake';

export class CrashingAuthenticationFake
  extends AuthenticationFake
  implements AuthenticationInterface
{
  private readonly failure: Error;

  constructor(failure: Error) {
    super();
    this.failure = failure;
  }

  override async signIn(): Promise<AuthenticationOutcome> {
    throw this.failure;
  }
}
