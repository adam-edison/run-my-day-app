import { ORPCError } from '@orpc/client';
import type { CreateTaskRequest, Task } from '@run-my-day/core/task';
import type {
  CreateTaskResult,
  TaskApiInterface,
  TaskRejection,
} from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { TaskApiClientInput } from '../task.domain';

const REJECTION_BY_CODE: Partial<Record<string, TaskRejection>> = {
  BAD_REQUEST: 'invalidTitle',
  UNPROCESSABLE_CONTENT: 'invalidTitle',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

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
      return { type: 'created', task };
    } catch (error) {
      return this.toRejection(error);
    }
  }

  private toRejection(error: unknown): CreateTaskResult {
    if (!(error instanceof ORPCError)) {
      throw error;
    }

    const rejection = REJECTION_BY_CODE[error.code];

    if (rejection === undefined) {
      throw error;
    }

    return { type: 'rejected', rejection };
  }
}
