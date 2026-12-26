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
    const userValue = asValue(signedInUser);
    context.scope.register({ signedInUser: userValue });

    return next();
  });

  readonly signedInApi = api.use(this.requireSignedInUser);

  constructor({ authenticationClient }: { authenticationClient: AuthenticationClientInterface }) {
    this.authenticationClient = authenticationClient;
  }

  private async findSignedInUser(headers: IncomingHttpHeaders): Promise<SignedInUser> {
    try {
      return await this.authenticationClient.findSignedInUserOrThrow(headers);
    } catch (error) {
      throw this.toApiError(error);
    }
  }

  private toApiError(error: unknown): unknown {
    if (error instanceof UnauthorizedError) {
      return new ORPCError('UNAUTHORIZED');
    }

    return error;
  }
}
