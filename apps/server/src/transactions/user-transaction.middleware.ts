import { ORPCError } from '@orpc/server';
import { asValue } from 'awilix';

import { api } from '../api/api.router';

export class UserTransactionMiddleware {
  private readonly runAsSignedInUser = api.middleware(async ({ context, next }) => {
    const { scope } = context;

    if (!scope.hasRegistration('signedInUser')) {
      throw new ORPCError('UNAUTHORIZED');
    }

    const { databaseClient, signedInUser } = scope.cradle;

    return databaseClient.runAsUser({
      userId: signedInUser.id,
      run: async databaseTransaction => {
        scope.register({ databaseTransaction: asValue(databaseTransaction) });
        return next();
      },
    });
  });

  readonly signedInApi = api.use(this.runAsSignedInUser);
}
