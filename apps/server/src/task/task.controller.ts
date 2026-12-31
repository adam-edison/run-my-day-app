import { ORPCError } from '@orpc/server';
import type { SavedTask, Task, TaskChangeRequest, UpdateTaskRequest } from '@run-my-day/core/task';

import { resolveApiResult } from '../api/api.domain';
import { UnknownPlaylistError } from '../music-setting/music-setting.error';
import { RoutinesWithTaskTooLongError } from '../routine/routine.error';
import type { TaskChangeServices, TaskControllerInput, TaskServiceInterface } from './task.domain';
import {
  CompletionUndoOutdatedError,
  DoneStepChangedError,
  EndCountBelowCompletionsError,
  InvalidTaskSaveError,
  StepAlreadyDoneError,
  StepNotFoundError,
  TaskLockedError,
  TaskNotFoundError,
  TaskTooLongError,
} from './task.error';

export class TaskController {
  readonly routes;

  constructor(input: TaskControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: TaskControllerInput) {
    const { tasks } = userTransactionMiddleware.signedInApi;
    return {
      create: tasks.create.handler(({ context, input }) =>
        context.scope.cradle.taskService.createTask(input)
      ),
      list: tasks.list.handler(({ context }) => context.scope.cradle.taskService.findTasks()),
      get: tasks.get.handler(({ context, input }) => {
        const result = context.scope.cradle.taskService.getTask(input);
        return resolveApiResult(result, toTaskApiError);
      }),
      update: tasks.update.handler(({ context, input }) => {
        const { appliedChangeService, taskService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => taskService.updateTask(input),
          readApplied: () => readSavedTask(taskService, input),
        });
        return resolveApiResult(result, toTaskApiError);
      }),
      markStepDone: tasks.markStepDone.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.taskProgressService.markStepDone(input)
        )
      ),
      moveToNextDate: tasks.moveToNextDate.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.taskProgressService.moveToNextDate(input)
        )
      ),
      setStepReady: tasks.setStepReady.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.taskProgressService.setStepReady(input)
        )
      ),
      interruptStep: tasks.interruptStep.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.taskProgressService.interruptStep(input)
        )
      ),
      restoreProgress: tasks.restoreProgress.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.taskProgressService.restoreProgress(input)
        )
      ),
      undoCompletion: tasks.undoCompletion.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.completionUndoService.undoCompletion(input)
        )
      ),
      complete: tasks.complete.handler(({ context, input }) =>
        applyTaskChangeOnce(context.scope.cradle, input, () =>
          context.scope.cradle.taskProgressService.completeTask(input)
        )
      ),
    };
  }
}

function applyTaskChangeOnce(
  { appliedChangeService, taskService }: TaskChangeServices,
  input: TaskChangeRequest,
  apply: () => Promise<Task>
): Promise<Task> {
  const result = appliedChangeService.applyOnce({
    changeId: input.changeId,
    apply,
    readApplied: () => taskService.getTask({ id: input.id }),
  });
  return resolveApiResult(result, toTaskApiError);
}

async function readSavedTask(
  taskService: TaskServiceInterface,
  { id, editEventId }: UpdateTaskRequest
): Promise<SavedTask> {
  const task = await taskService.getTask({ id });
  return { task, editEventId };
}

function toTaskApiError(error: unknown): unknown {
  if (error instanceof TaskNotFoundError || error instanceof StepNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof InvalidTaskSaveError) {
    return new ORPCError('BAD_REQUEST', { message: error.message, data: { issues: error.issues } });
  }

  if (error instanceof UnknownPlaylistError) {
    return new ORPCError('BAD_REQUEST', { message: error.message });
  }

  if (isTaskConflict(error)) {
    return new ORPCError('CONFLICT', { message: error.message });
  }

  if (error instanceof EndCountBelowCompletionsError) {
    return new ORPCError('PRECONDITION_FAILED', { message: error.message });
  }

  if (error instanceof TaskTooLongError) {
    return new ORPCError('TASK_TOO_LONG', { status: 422, message: error.message });
  }

  if (error instanceof RoutinesWithTaskTooLongError) {
    const data = { routineNames: error.routineNames };
    return new ORPCError('ROUTINE_TOO_LONG', { status: 422, message: error.message, data });
  }

  if (error instanceof TaskLockedError) {
    return new ORPCError('LOCKED', { status: 423, message: error.message });
  }

  return error;
}

function isTaskConflict(error: unknown): error is Error {
  return (
    error instanceof DoneStepChangedError ||
    error instanceof StepAlreadyDoneError ||
    error instanceof CompletionUndoOutdatedError
  );
}
