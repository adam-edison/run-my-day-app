import type { CreateTaskRequest, Task } from '@run-my-day/core/task';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { withRequestTimeout } from '../api/api.client';
import type { RpcClient } from '../api/api.domain';
import type { TaskApiClientInput } from './task.domain';

export class TaskApiClient implements TaskApiInterface {
  private readonly rpcClient: RpcClient;

  constructor({ rpcClient }: TaskApiClientInput) {
    this.rpcClient = rpcClient;
  }

  listTasks(signal: AbortSignal): Promise<Task[]> {
    return this.rpcClient.tasks.list({}, { signal: withRequestTimeout(signal) });
  }

  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<Task> {
    return this.rpcClient.tasks.create(request, { signal: withRequestTimeout(signal) });
  }
}
