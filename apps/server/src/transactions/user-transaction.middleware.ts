import { asValue } from 'awilix';

import { api, type ApiContext, readClientId } from '../api/api.domain';
import type { SignedInUserMiddleware } from '../authentication/signed-in-user.middleware';
import { CHANGED_AREAS, type ChangeNoticeClientInterface } from '../device-sync/device-sync.domain';

interface UserTransactionMiddlewareInput {
  signedInUserMiddleware: SignedInUserMiddleware;
  changeNoticeClient: ChangeNoticeClientInterface;
}

export class UserTransactionMiddleware {
  readonly signedInApi;
  private readonly changeNoticeClient: ChangeNoticeClientInterface;

  constructor({ signedInUserMiddleware, changeNoticeClient }: UserTransactionMiddlewareInput) {
    this.changeNoticeClient = changeNoticeClient;
    const userTransaction = this.createMiddleware();
    this.signedInApi = signedInUserMiddleware.signedInApi.use(userTransaction);
  }

  private createMiddleware() {
    return api.middleware(async ({ context, next, path, procedure }) => {
      const { scope } = context;
      const { databaseClient, signedInUser } = scope.cradle;

      const result = await databaseClient.runAsUser({
        userId: signedInUser.id,
        run: async databaseTransaction => {
          scope.register({ databaseTransaction: asValue(databaseTransaction) });
          return next();
        },
      });

      if (procedure['~orpc'].route.method !== 'GET') {
        this.publishChange(context, path);
      }

      return result;
    });
  }

  private publishChange({ scope, headers }: ApiContext, path: readonly string[]): void {
    const [area] = Object.entries(CHANGED_AREAS).flatMap(([part, changedArea]) =>
      part === path[0] ? [changedArea] : []
    );

    if (area !== undefined) {
      const userId = scope.cradle.signedInUser.id;
      const clientId = readClientId(headers);
      this.changeNoticeClient.publish({ userId, area, clientId });
    }
  }
}
