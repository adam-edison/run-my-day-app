import type { IncomingHttpHeaders } from 'node:http';

import type { SignedInUser } from '../../../src/authentication/authentication.domain';
import { UnauthorizedError } from '../../../src/authentication/authentication.error';
import { AuthenticationClientFake } from './authentication-client.fake';

export class HeaderAuthenticationClientFake extends AuthenticationClientFake {
  override async findSignedInUserOrThrow(headers?: IncomingHttpHeaders): Promise<SignedInUser> {
    const userId = String(headers?.['x-test-user'] ?? '');

    if (userId === '') {
      throw new UnauthorizedError();
    }

    return { id: userId };
  }
}
