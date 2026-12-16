import { api, type ApiRouterInput } from './api.domain';

export class ApiRouter {
  readonly router;
  readonly csrfExemptPaths = ['health'];

  constructor({
    healthController,
    taskController,
    routineController,
    projectController,
    taskViewController,
    activityLogController,
    dayAndTimeController,
  }: ApiRouterInput) {
    this.router = api.router({
      health: healthController.route,
      tasks: taskController.routes,
      routines: routineController.routes,
      projects: projectController.routes,
      taskViews: taskViewController.routes,
      activityLog: activityLogController.routes,
      dayAndTime: dayAndTimeController.routes,
    });
  }
}
