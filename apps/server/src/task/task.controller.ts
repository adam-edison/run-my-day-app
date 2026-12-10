import type { TaskControllerInput } from './task.domain';

export class TaskController {
  readonly routes;

  constructor({ userTransactionMiddleware }: TaskControllerInput) {
    const { tasks } = userTransactionMiddleware.signedInApi;
    this.routes = {
      create: tasks.create.handler(({ context, input }) =>
        context.scope.cradle.taskService.createTask(input)
      ),
      list: tasks.list.handler(({ context }) => context.scope.cradle.taskService.findTasks()),
    };
  }
}
