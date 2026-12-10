import { api } from '../api/api.domain';

export class HealthController {
  readonly route = api.health.handler(({ context }) =>
    context.scope.cradle.healthService.readHealth()
  );
}
