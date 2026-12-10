import type { CreateTaskRequest, Task } from '@run-my-day/core/task';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../api/api.domain';
import type { TaskApiClientInput } from './task.domain';

export class TaskApiClient implements TaskApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listTasks(signal: AbortSignal): Promise<Task[]> {
    return this.serverConnection.rpc.tasks.list({}, { signal });
  }

  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<Task> {
    return this.serverConnection.rpc.tasks.create(request, { signal });
  }
}
