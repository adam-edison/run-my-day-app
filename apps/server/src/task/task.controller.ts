import type { TaskControllerInput } from './task.domain';

export class TaskController {
  readonly routes;

  constructor(input: TaskControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: TaskControllerInput) {
    const { tasks } = userTransactionMiddleware.signedInApi;
    return {
      create: tasks.create.handler(({ context, input }) =>
        context.scope.cradle.taskService.createTask(input)
      ),
      list: tasks.list.handler(({ context }) => context.scope.cradle.taskService.findTasks()),
    };
  }
}
