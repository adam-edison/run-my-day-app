import type { ActivityLogControllerInput } from './activity-log.domain';

export class ActivityLogController {
  readonly routes;

  constructor({ userTransactionMiddleware }: ActivityLogControllerInput) {
    const { activityLog } = userTransactionMiddleware.signedInApi;
    this.routes = {
      list: activityLog.list.handler(({ context }) =>
        context.scope.cradle.activityLogService.findEvents()
      ),
    };
  }
}
