import type { ServerResponse } from 'node:http';

import {
  type AuthenticationClientInterface,
  type SignedInUser,
  UnauthorizedError,
} from '../../../src/authentication/authentication.domain';

const NOT_FOUND = 404;

export const SIGNED_IN_USER: SignedInUser = { id: '0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11' };

export class AuthenticationClientFake implements AuthenticationClientInterface {
  async handleRequest(_request: unknown, response: ServerResponse): Promise<void> {
    response.statusCode = NOT_FOUND;
    response.end();
  }

  async findSignedInUserOrThrow(): Promise<SignedInUser> {
    throw new UnauthorizedError();
  }
}

export class SignedInAuthenticationClientFake extends AuthenticationClientFake {
  override async findSignedInUserOrThrow(): Promise<SignedInUser> {
    return SIGNED_IN_USER;
  }
}
