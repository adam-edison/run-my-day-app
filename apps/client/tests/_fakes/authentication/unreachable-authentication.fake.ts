import type { AuthenticationInterface } from '@run-my-day/core/authentication';

import { AuthenticationFake } from './authentication.fake';

export class UnreachableAuthenticationFake
  extends AuthenticationFake
  implements AuthenticationInterface
{
  protected override async isServerReachable(): Promise<boolean> {
    return false;
  }
}
