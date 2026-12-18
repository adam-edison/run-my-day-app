import type { ActivityLogControllerInput } from './activity-log.domain';

export class ActivityLogController {
  readonly routes;

  constructor({ userTransactionMiddleware }: ActivityLogControllerInput) {
    const { activityLog } = userTransactionMiddleware.signedInApi;
    this.routes = {
      list: activityLog.list.handler(({ context }) =>
        context.scope.cradle.activityLogService.findEvents()
      ),
      recordRunStart: activityLog.recordRunStart.handler(async ({ context, input }) => {
        await context.scope.cradle.activityLogService.recordRunStart(input);
        return {};
      }),
      recordRunEnd: activityLog.recordRunEnd.handler(async ({ context, input }) => {
        await context.scope.cradle.activityLogService.recordRunEnd(input);
        return {};
      }),
    };
  }
}
