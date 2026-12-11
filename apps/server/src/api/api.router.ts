import { api, type ApiRouterInput } from './api.domain';

export class ApiRouter {
  readonly router;
  readonly csrfExemptPaths = ['health'];

  constructor({
    healthController,
    taskController,
    activityLogController,
    dayAndTimeController,
  }: ApiRouterInput) {
    this.router = api.router({
      health: healthController.route,
      tasks: taskController.routes,
      activityLog: activityLogController.routes,
      dayAndTime: dayAndTimeController.routes,
    });
  }
}
