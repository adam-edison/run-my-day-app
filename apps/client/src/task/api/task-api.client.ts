import { ORPCError } from '@orpc/client';
import type { CreateTaskRequest, Task } from '@run-my-day/core/task';
import type { CreateTaskResult, TaskApiInterface } from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { TaskApiClientInput } from '../task.domain';

export class TaskApiClient implements TaskApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listTasks(signal: AbortSignal): Promise<Task[]> {
    return this.serverConnection.rpc.tasks.list({}, { signal });
  }

  async createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.create(request, { signal });
      return { task };
    } catch (error) {
      return this.toRejection(error);
    }
  }

  private toRejection(error: unknown): CreateTaskResult {
    if (!(error instanceof ORPCError)) {
      throw error;
    }

    switch (error.code) {
      case 'BAD_REQUEST':
      case 'UNPROCESSABLE_CONTENT':
        return { rejection: 'invalidTitle' };
      case 'UNAUTHORIZED':
        return { rejection: 'unauthorized' };
      case 'FORBIDDEN':
        return { rejection: 'forbidden' };
      default:
        throw error;
    }
  }
}
