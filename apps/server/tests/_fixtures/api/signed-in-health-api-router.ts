import type { UserTransactionMiddleware } from '../../../src/transactions/user-transaction.middleware';

export class SignedInHealthApiRouter {
  readonly router;
  readonly csrfExemptPaths: string[] = [];

  constructor({
    userTransactionMiddleware,
  }: {
    userTransactionMiddleware: UserTransactionMiddleware;
  }) {
    this.router = {
      health: userTransactionMiddleware.signedInApi.health.handler(({ context }) =>
        context.scope.cradle.healthController.readHealth()
      ),
    };
  }
}
