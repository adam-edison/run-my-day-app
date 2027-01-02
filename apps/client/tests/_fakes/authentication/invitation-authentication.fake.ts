import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
} from '@run-my-day/core/authentication';

import { AuthenticationFake } from './authentication.fake';

export class InvitationAuthenticationFake
  extends AuthenticationFake
  implements AuthenticationInterface
{
  private readonly validCode: string;

  constructor(validCode: string) {
    super();
    this.validCode = validCode;
  }

  override async signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    if (account.invitationCode === this.validCode) {
      return super.signUp(account, signal);
    }

    this.signUpRequests.push({ account: { ...account }, signal });
    return { type: 'refused', reason: 'invitationCodeRefused' };
  }
}
