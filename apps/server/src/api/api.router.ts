import { api, type ApiRouterInput } from './api.domain';

export class ApiRouter {
  readonly router;
  readonly csrfExemptPaths = ['health', 'taskImages.read'];

  constructor({
    healthController,
    taskController,
    taskCommentController,
    taskImageController,
    routineController,
    taskViewController,
    activityLogController,
    dayAndTimeController,
  }: ApiRouterInput) {
    this.router = api.router({
      health: healthController.route,
      tasks: taskController.routes,
      taskComments: taskCommentController.routes,
      taskImages: taskImageController.routes,
      routines: routineController.routes,
      taskViews: taskViewController.routes,
      activityLog: activityLogController.routes,
      dayAndTime: dayAndTimeController.routes,
    });
  }
}
