import type {
  CreateTaskViewRequest,
  TaskView,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type { TaskViewApiInterface } from '@run-my-day/core/task-view-picker';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { TaskViewApiClientInput } from '../task-view.domain';

export class TaskViewApiClient implements TaskViewApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskViewApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listTaskViews(signal: AbortSignal): Promise<TaskView[]> {
    return this.serverConnection.rpc.taskViews.list({}, { signal });
  }

  createTaskView(request: CreateTaskViewRequest, signal: AbortSignal): Promise<TaskView> {
    return this.serverConnection.rpc.taskViews.create(request, { signal });
  }

  updateTaskView(request: UpdateTaskViewRequest, signal: AbortSignal): Promise<TaskView> {
    return this.serverConnection.rpc.taskViews.update(request, { signal });
  }

  async listRoutineTaskIds(signal: AbortSignal): Promise<string[]> {
    const routines = await this.serverConnection.rpc.routines.list({}, { signal });
    const entries = routines.flatMap(routine => routine.entries);
    return entries.map(entry => entry.task.id);
  }
}
