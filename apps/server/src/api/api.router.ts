import { api } from './api-implementer';

export class ApiRouter {
  readonly router = api.router({
    health: api.health.handler(({ context }) => context.scope.cradle.healthController.readHealth()),
  });
}
