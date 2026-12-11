import type { IncomingHttpHeaders } from 'node:http';

import { ORPCError } from '@orpc/server';
import { asValue } from 'awilix';

import { api } from '../api/api.domain';
import type { AuthenticationClientInterface, SignedInUser } from './authentication.domain';
import { UnauthorizedError } from './authentication.error';

export class SignedInUserMiddleware {
  private readonly authenticationClient: AuthenticationClientInterface;

  readonly requireSignedInUser = api.middleware(async ({ context, next }) => {
    const signedInUser = await this.findSignedInUser(context.headers);
    context.scope.register({ signedInUser: asValue(signedInUser) });
    return next();
  });

  constructor({ authenticationClient }: { authenticationClient: AuthenticationClientInterface }) {
    this.authenticationClient = authenticationClient;
  }

  private async findSignedInUser(headers: IncomingHttpHeaders): Promise<SignedInUser> {
    try {
      return await this.authenticationClient.findSignedInUserOrThrow(headers);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw new ORPCError('UNAUTHORIZED');
      }

      throw error;
    }
  }
}
