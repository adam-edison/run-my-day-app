import { ORPCError } from '@orpc/client';
import type {
  CreateTaskRequest,
  Task,
  TaskIdRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  DeleteTaskResult,
  LoadTaskResult,
  RenameTaskResult,
  TaskEditorApiInterface,
  TaskEditorRefusal,
} from '@run-my-day/core/task-editor';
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

export class TaskApiClient implements TaskApiInterface, TaskEditorApiInterface {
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

  async getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.get(request, { signal });
      return { type: 'loaded', task };
    } catch (error) {
      return this.toEditorRejection(error);
    }
  }

  async renameTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<RenameTaskResult> {
    try {
      await this.serverConnection.rpc.tasks.update(request, { signal });
      return { type: 'saved' };
    } catch (error) {
      return this.toEditorRejection(error);
    }
  }

  async deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult> {
    try {
      await this.serverConnection.rpc.tasks.delete(request, { signal });
      return { type: 'deleted' };
    } catch (error) {
      return this.toEditorRejection(error);
    }
  }

  private toEditorRejection(error: unknown): TaskEditorRefusal {
    if (error instanceof ORPCError && error.code === 'NOT_FOUND') {
      return { type: 'rejected', rejection: 'notFound' };
    }

    return this.toRejection(error);
  }

  private toRejection(error: unknown): Extract<CreateTaskResult, { type: 'rejected' }> {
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
