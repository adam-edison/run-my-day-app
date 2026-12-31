import { ORPCError } from '@orpc/client';
import type {
  CompleteTaskRequest,
  CreateTaskInput,
  CreateTaskResult,
  InterruptStepRequest,
  MarkStepDoneRequest,
  NextDateRequest,
  RestoreProgressRequest,
  SetStepReadyRequest,
  Task,
  TaskIdRequest,
  TaskRejection,
  UndoCompletionRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';
import {
  type CompleteTaskResult,
  type InterruptStepResult,
  type LoadTaskResult,
  type MarkStepDoneResult,
  type RestoreProgressResult,
  type RunStepApiInterface,
  type SaveTaskResult,
  type SetStepReadyResult,
  type TaskEditorApiInterface,
  type TaskEditorRefusal,
  type TaskEditorRejection,
  toStepRefusals,
  toTooLongRoutineNames,
} from '@run-my-day/core/task-editor';
import type { MoveToNextDateResult } from '@run-my-day/core/task-menu';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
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
  LOCKED: 'taskLocked',
};

const SAVE_REJECTION_BY_CODE: Partial<Record<string, TaskEditorRejection>> = {
  ...REJECTION_BY_CODE,
  ...TASK_REJECTION_BY_CODE,
  CONFLICT: 'doneStepLocked',
  PRECONDITION_FAILED: 'endCountBelowCompletions',
  TASK_TOO_LONG: 'taskTooLong',
};

const MARK_REJECTION_BY_CODE: Partial<Record<string, TaskEditorRejection>> = {
  ...TASK_REJECTION_BY_CODE,
  CONFLICT: 'alreadyDone',
};

const UNDO_REJECTION_BY_CODE: Partial<Record<string, TaskEditorRejection>> = {
  ...TASK_REJECTION_BY_CODE,
  CONFLICT: 'undoOutdated',
};

export class TaskApiClient
  implements TaskApiInterface, TaskEditorApiInterface, RunStepApiInterface
{
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listTasks(signal: AbortSignal): Promise<Task[]> {
    return this.serverConnection.rpc.tasks.list({}, { signal });
  }

  async createTask(request: CreateTaskInput, signal: AbortSignal): Promise<CreateTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.create(request, { signal });
      return { type: 'created', task };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }

  async getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.get(request, { signal });
      return { type: 'loaded', task };
    } catch (error) {
      return toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult> {
    try {
      const savedTask = await this.serverConnection.rpc.tasks.update(request, { signal });
      return { type: 'saved', savedTask };
    } catch (error) {
      if (error instanceof ORPCError && error.code === 'ROUTINE_TOO_LONG') {
        return { type: 'routinesTooLong', routineNames: toTooLongRoutineNames(error.data) };
      }

      return this.toEditorRejection(error, SAVE_REJECTION_BY_CODE);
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
      return this.toEditorRejection(error, MARK_REJECTION_BY_CODE);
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
      return this.toEditorRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async setStepReady(
    request: SetStepReadyRequest,
    signal: AbortSignal
  ): Promise<SetStepReadyResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.setStepReady(request, { signal });
      return { type: 'setReady', task };
    } catch (error) {
      return toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async interruptStep(
    request: InterruptStepRequest,
    signal: AbortSignal
  ): Promise<InterruptStepResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.interruptStep(request, { signal });
      return { type: 'interrupted', task };
    } catch (error) {
      return toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async completeTask(
    request: CompleteTaskRequest,
    signal: AbortSignal
  ): Promise<CompleteTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.complete(request, { signal });
      return { type: 'completed', task };
    } catch (error) {
      return toRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async moveToNextDate(
    request: NextDateRequest,
    signal: AbortSignal
  ): Promise<MoveToNextDateResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.moveToNextDate(request, { signal });
      return { type: 'moved', task };
    } catch (error) {
      return this.toEditorRejection(error, TASK_REJECTION_BY_CODE);
    }
  }

  async undoCompletion(
    { id, completionId, changeId }: UndoCompletionRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult> {
    try {
      const request = { id, completionId, changeId };
      const task = await this.serverConnection.rpc.tasks.undoCompletion(request, { signal });
      return { type: 'restored', task };
    } catch (error) {
      return toRejection(error, UNDO_REJECTION_BY_CODE);
    }
  }

  private toEditorRejection(
    error: unknown,
    rejectionByCode: Partial<Record<string, TaskEditorRejection>>
  ): TaskEditorRefusal {
    const isBadRequest = error instanceof ORPCError && error.code === 'BAD_REQUEST';
    const [stepRefusal] = isBadRequest ? toStepRefusals(error.data) : [];

    if (stepRefusal !== undefined) {
      return { type: 'rejected', rejection: stepRefusal };
    }

    return toRejection(error, rejectionByCode);
  }
}
