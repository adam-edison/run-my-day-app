import { asValue } from 'awilix';

import { api } from '../api/api.router';
import type { SignedInUserMiddleware } from '../authentication/signed-in-user.middleware';

const runAsSignedInUser = api.middleware(async ({ context, next }) => {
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

export class UserTransactionMiddleware {
  readonly signedInApi;

  constructor({ signedInUserMiddleware }: { signedInUserMiddleware: SignedInUserMiddleware }) {
    this.signedInApi = api.use(signedInUserMiddleware.requireSignedInUser).use(runAsSignedInUser);
  }
}
