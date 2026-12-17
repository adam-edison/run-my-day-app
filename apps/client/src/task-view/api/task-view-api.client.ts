import { ORPCError } from '@orpc/client';
import type {
  CreateTaskViewRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewIdRequest,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type {
  TaskViewApiInterface,
  TaskViewDeleteResult,
  TaskViewSaveResult,
} from '@run-my-day/core/task-view-picker';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { TaskViewApiClientInput } from '../task-view.domain';

const REFUSAL_CODES = new Set([
  'BAD_REQUEST',
  'UNPROCESSABLE_CONTENT',
  'UNAUTHORIZED',
  'FORBIDDEN',
]);

export class TaskViewApiClient implements TaskViewApiInterface {
  private readonly serverConnection: ServerConnectionInterface;
  private readonly routineApi: TaskViewApiClientInput['routineApi'];

  constructor({ serverConnection, routineApi }: TaskViewApiClientInput) {
    this.serverConnection = serverConnection;
    this.routineApi = routineApi;
  }

  listTaskViews(signal: AbortSignal): Promise<TaskView[]> {
    return this.serverConnection.rpc.taskViews.list({}, { signal });
  }

  createTaskView(request: CreateTaskViewRequest, signal: AbortSignal): Promise<TaskView> {
    return this.serverConnection.rpc.taskViews.create(request, { signal });
  }

  async updateTaskView(
    request: UpdateTaskViewRequest,
    signal: AbortSignal
  ): Promise<TaskViewSaveResult> {
    try {
      const view = await this.serverConnection.rpc.taskViews.update(request, { signal });
      return { type: 'saved', view };
    } catch (error) {
      return toSaveRefusal(error);
    }
  }

  async renameTaskView(
    request: RenameTaskViewRequest,
    signal: AbortSignal
  ): Promise<TaskViewSaveResult> {
    try {
      const view = await this.serverConnection.rpc.taskViews.rename(request, { signal });
      return { type: 'saved', view };
    } catch (error) {
      return toSaveRefusal(error);
    }
  }

  async deleteTaskView(
    request: TaskViewIdRequest,
    signal: AbortSignal
  ): Promise<TaskViewDeleteResult> {
    try {
      await this.serverConnection.rpc.taskViews.delete(request, { signal });
      return { type: 'deleted' };
    } catch (error) {
      if (error instanceof ORPCError && error.code === 'NOT_FOUND') {
        return { type: 'deleted' };
      }

      if (error instanceof ORPCError && REFUSAL_CODES.has(error.code)) {
        return { type: 'refused' };
      }

      throw error;
    }
  }

  async listRoutineTaskIds(signal: AbortSignal): Promise<string[]> {
    const routines = await this.routineApi.listRoutines(signal);
    const entries = routines.flatMap(routine => routine.entries);
    return entries.flatMap(entry => ('task' in entry ? [entry.task.id] : []));
  }
}

function toSaveRefusal(error: unknown): TaskViewSaveResult {
  if (error instanceof ORPCError && error.code === 'NOT_FOUND') {
    return { type: 'missing' };
  }

  if (error instanceof ORPCError && REFUSAL_CODES.has(error.code)) {
    return { type: 'refused' };
  }

  throw error;
}
