import type { ServerResponse } from 'node:http';

import type {
  AuthenticationClientInterface,
  SignedInUser,
} from '../../../src/authentication/authentication.domain';
import { UnauthorizedError } from '../../../src/authentication/authentication.error';

const NOT_FOUND = 404;

export class AuthenticationClientFake implements AuthenticationClientInterface {
  async handleRequest(_request: unknown, response: ServerResponse): Promise<void> {
    response.statusCode = NOT_FOUND;
    response.end();
  }

  async findSignedInUserOrThrow(): Promise<SignedInUser> {
    throw new UnauthorizedError();
  }

  async close(): Promise<void> {}
}

export class SignedInAuthenticationClientFake extends AuthenticationClientFake {
  private readonly signedInUser: SignedInUser;

  constructor(signedInUser: SignedInUser) {
    super();
    this.signedInUser = signedInUser;
  }

  override async findSignedInUserOrThrow(): Promise<SignedInUser> {
    return this.signedInUser;
  }
}
