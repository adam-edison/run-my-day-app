import type { IncomingHttpHeaders } from 'node:http';

import { implement } from '@orpc/server';
import { contract } from '@run-my-day/core/contract';

import type { RequestScope } from '../app.container';

export interface ApiContext {
  scope: RequestScope;
  headers: IncomingHttpHeaders;
}

export const api = implement(contract).$context<ApiContext>();

export class ApiRouter {
  readonly router = api.router({
    health: api.health.handler(({ context }) => context.scope.cradle.healthController.readHealth()),
  });

  readonly csrfExemptPaths = ['health'];
}
