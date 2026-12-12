import { ORPCError } from '@orpc/client';
import type {
  CreateTaskRequest,
  CreateTaskResult,
  MarkStepDoneRequest,
  ReopenTaskRequest,
  RestoreProgressRequest,
  StepIdRequest,
  Task,
  TaskIdRequest,
  TaskRejection,
  UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  DeleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  ReopenStepResult,
  ReopenTaskResult,
  RestoreProgressResult,
  SaveTaskResult,
  TaskEditorApiInterface,
  TaskEditorRejection,
} from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { TaskApiClientInput } from '../task.domain';

const REJECTION_BY_CODE: Partial<Record<string, TaskRejection>> = {
  BAD_REQUEST: 'invalidTitle',
  UNPROCESSABLE_CONTENT: 'invalidTitle',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const TASK_REJECTION_BY_CODE: Partial<Record<string, TaskEditorRejection>> = {
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const SAVE_REJECTION_BY_CODE = { ...REJECTION_BY_CODE, ...TASK_REJECTION_BY_CODE };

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
      return this.toRejection(error, REJECTION_BY_CODE);
    }
  }

  async getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.get(request, { signal });
      return { type: 'loaded', task };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult> {
    try {
      const savedTask = await this.serverConnection.rpc.tasks.update(request, { signal });
      return { type: 'saved', savedTask };
    } catch (error) {
      return this.toRejection(error, SAVE_REJECTION_BY_CODE);
    }
  }

  async markStepDone(
    request: MarkStepDoneRequest,
    signal: AbortSignal
  ): Promise<MarkStepDoneResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.markStepDone(request, { signal });
      return { type: 'markedDone', task };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async reopenStep(request: StepIdRequest, signal: AbortSignal): Promise<ReopenStepResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.reopenStep(request, { signal });
      return { type: 'reopened', task };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async reopenTask(request: ReopenTaskRequest, signal: AbortSignal): Promise<ReopenTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.reopen(request, { signal });
      return { type: 'taskReopened', task };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async restoreProgress(
    request: RestoreProgressRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.restoreProgress(request, { signal });
      return { type: 'restored', task };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async completeTask(request: TaskIdRequest, signal: AbortSignal): Promise<CompleteTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.complete(request, { signal });
      return { type: 'completed', task };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult> {
    try {
      await this.serverConnection.rpc.tasks.delete(request, { signal });
      return { type: 'deleted' };
    } catch (error) {
      return this.toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  private toRejection<Rejection>(
    error: unknown,
    rejectionByCode: Partial<Record<string, Rejection>>
  ): { type: 'rejected'; rejection: Rejection } {
    if (!(error instanceof ORPCError)) {
      throw error;
    }

    const rejection = rejectionByCode[error.code];

    if (rejection === undefined) {
      throw error;
    }

    return { type: 'rejected', rejection };
  }
}
