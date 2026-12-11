import { asValue } from 'awilix';

import { api } from '../api/api.domain';
import type { SignedInUserMiddleware } from '../authentication/signed-in-user.middleware';

export class UserTransactionMiddleware {
  readonly signedInApi;

  constructor({ signedInUserMiddleware }: { signedInUserMiddleware: SignedInUserMiddleware }) {
    this.signedInApi = api
      .use(signedInUserMiddleware.requireSignedInUser)
      .use(this.createMiddleware());
  }

  private createMiddleware() {
    return api.middleware(async ({ context, next }) => {
      const { scope } = context;
      const { databaseClient, signedInUser } = scope.cradle;

      return databaseClient.runAsUser({
        userId: signedInUser.id,
        run: async databaseTransaction => {
          scope.register({ databaseTransaction: asValue(databaseTransaction) });
          return next();
        },
      });
    });
  }
}
