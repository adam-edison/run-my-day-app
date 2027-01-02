import { api } from '../api/api.domain';

export class SignUpRulesController {
  readonly route = api.signUpRules.handler(({ context }) =>
    context.scope.cradle.signUpRulesService.readRules()
  );
}
