import type {
  CreateTaskViewRequest,
  DeleteTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  TaskView,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  TaskViewApiClientInput,
  TaskViewRejection,
  TaskViewServerInterface,
  TaskViewServerResult,
} from '../task-view.domain';

const REJECTION_BY_CODE: Partial<Record<string, TaskViewRejection>> = {
  BAD_REQUEST: 'invalid',
  UNPROCESSABLE_CONTENT: 'invalid',
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class TaskViewApiClient implements TaskViewServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskViewApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listTaskViews(signal: AbortSignal): Promise<TaskView[]> {
    return this.serverConnection.rpc.taskViews.list({}, { signal });
  }

  createTaskView(
    request: CreateTaskViewRequest,
    signal: AbortSignal
  ): Promise<TaskViewServerResult> {
    const answer = this.serverConnection.rpc.taskViews.create(request, { signal });
    return toServerResult(answer);
  }

  updateTaskView(
    request: UpdateTaskViewRequest,
    signal: AbortSignal
  ): Promise<TaskViewServerResult> {
    const answer = this.serverConnection.rpc.taskViews.update(request, { signal });
    return toServerResult(answer);
  }

  renameTaskView(
    request: RenameTaskViewRequest,
    signal: AbortSignal
  ): Promise<TaskViewServerResult> {
    const answer = this.serverConnection.rpc.taskViews.rename(request, { signal });
    return toServerResult(answer);
  }

  deleteTaskView(
    request: DeleteTaskViewRequest,
    signal: AbortSignal
  ): Promise<TaskViewServerResult> {
    const answer = this.serverConnection.rpc.taskViews.delete(request, { signal });
    return toServerResult(answer);
  }

  saveManualOrder(request: ManualOrderRequest, signal: AbortSignal): Promise<TaskViewServerResult> {
    const answer = this.serverConnection.rpc.taskViews.saveManualOrder(request, { signal });
    return toServerResult(answer);
  }

  addToManualOrder(
    request: ManualOrderRequest,
    signal: AbortSignal
  ): Promise<TaskViewServerResult> {
    const answer = this.serverConnection.rpc.taskViews.addToManualOrder(request, { signal });
    return toServerResult(answer);
  }
}

async function toServerResult(answer: Promise<unknown>): Promise<TaskViewServerResult> {
  try {
    await answer;
    return { type: 'saved' };
  } catch (error) {
    return toRejection(error, REJECTION_BY_CODE);
  }
}
