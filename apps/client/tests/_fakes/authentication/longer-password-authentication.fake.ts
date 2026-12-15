import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
} from '@run-my-day/core/authentication';

import { AuthenticationFake } from './authentication.fake';

export class LongerPasswordAuthenticationFake
  extends AuthenticationFake
  implements AuthenticationInterface
{
  override async signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    this.signUpRequests.push({ account: { ...account }, signal });
    signal?.throwIfAborted();
    return { type: 'refused', reason: 'passwordTooShort' };
  }
}
