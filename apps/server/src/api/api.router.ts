import { api, type ApiRouterInput } from './api.domain';

export class ApiRouter {
  readonly router;
  readonly csrfExemptPaths = ['health'];

  constructor({
    healthController,
    taskController,
    taskCommentController,
    routineController,
    activityLogController,
  }: ApiRouterInput) {
    this.router = api.router({
      health: healthController.route,
      tasks: taskController.routes,
      taskComments: taskCommentController.routes,
      routines: routineController.routes,
      activityLog: activityLogController.routes,
    });
  }
}
