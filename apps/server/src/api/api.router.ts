import type { IncomingHttpHeaders } from 'node:http';

import { implement } from '@orpc/server';
import { contract } from '@run-my-day/core/contract';

import type { RequestScope } from '../app.container';
import type { UserTransactionMiddleware } from '../transactions/user-transaction.middleware';

export interface ApiContext {
  scope: RequestScope;
  headers: IncomingHttpHeaders;
}

export const api = implement(contract).$context<ApiContext>();

export class ApiRouter {
  readonly router;
  readonly csrfExemptPaths = ['health'];

  constructor({
    userTransactionMiddleware,
  }: {
    userTransactionMiddleware: UserTransactionMiddleware;
  }) {
    const { signedInApi } = userTransactionMiddleware;
    this.router = api.router({
      health: api.health.handler(({ context }) =>
        context.scope.cradle.healthController.readHealth()
      ),
      tasks: {
        create: signedInApi.tasks.create.handler(({ context, input }) =>
          context.scope.cradle.taskController.createTask(input)
        ),
        list: signedInApi.tasks.list.handler(({ context }) =>
          context.scope.cradle.taskController.findTasks()
        ),
      },
    });
  }
}
