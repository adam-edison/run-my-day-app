import { fromCallback } from 'xstate';

import type { RoutineIdRequest, UpdateRoutineRequest } from '../routine/routine.domain';
import type { CreateTaskInput } from '../task/task-create.domain';
import type {
  AttemptRoutineEditorRequest,
  RoutineEditorApiInterface,
  RoutineEditorApis,
  RoutineEditorEvent,
  UnconfirmedRoutineChange,
} from './routine-editor.domain';
import type { CreatedTaskInput } from './created-task.domain';

export function createRoutineEditorRequests({
  routineApi,
  taskApi,
  dayAndTimeApi,
}: RoutineEditorApis) {
  return {
    loadRoutine: fromAttempt<RoutineIdRequest>(async (request, signal) => {
      try {
        const [result, tasks, routines, dayAndTimeHistory] = await Promise.all([
          routineApi.getRoutine(request, signal),
          taskApi.listTasks(signal),
          routineApi.listRoutines(signal),
          dayAndTimeApi.listDayAndTimeHistory(signal),
        ]);
        return result.type === 'loaded'
          ? { type: 'loaded', routine: result.routine, tasks, routines, dayAndTimeHistory }
          : { type: 'loadRefused', rejection: result.rejection };
      } catch {
        return { type: 'loadFailed' };
      }
    }),
    refreshTasks: fromAttempt<null>(async (_request, signal) => {
      try {
        const [tasks, routines, dayAndTimeHistory] = await Promise.all([
          taskApi.listTasks(signal),
          routineApi.listRoutines(signal),
          dayAndTimeApi.listDayAndTimeHistory(signal),
        ]);
        return { type: 'tasksRefreshed', tasks, routines, dayAndTimeHistory };
      } catch {
        return { type: 'refreshFailed' };
      }
    }),
    saveRoutine: fromAttempt<UpdateRoutineRequest>(async (request, signal) => {
      try {
        const result = await routineApi.saveRoutine(request, signal);
        return result.type === 'saved'
          ? { type: 'saved', routine: result.routine }
          : { type: 'saveRefused', rejection: result.rejection };
      } catch {
        return { type: 'saveUnconfirmed' };
      }
    }),
    archiveRoutine: fromAttempt<RoutineIdRequest>((request, signal) =>
      attemptArchiveChange({ request, change: 'archive' }, signal, (...args) =>
        routineApi.archiveRoutine(...args)
      )
    ),
    restoreRoutine: fromAttempt<RoutineIdRequest>((request, signal) =>
      attemptArchiveChange({ request, change: 'restore' }, signal, (...args) =>
        routineApi.restoreRoutine(...args)
      )
    ),
    saveCreatedTask: fromAttempt<CreatedTaskInput>((input, signal) =>
      attemptCreatedTaskChange(taskApi, input, signal)
    ),
    createTask: fromAttempt<CreateTaskInput>(async (request, signal) => {
      try {
        const result = await taskApi.createTask(request, signal);
        return result.type === 'created'
          ? { type: 'taskCreated', task: result.task }
          : { type: 'taskCreateRefused', rejection: result.rejection };
      } catch {
        return { type: 'taskCreateUnconfirmed', request };
      }
    }),
  };
}

async function attemptCreatedTaskChange(
  taskApi: RoutineEditorApis['taskApi'],
  { change, title, request }: CreatedTaskInput,
  signal: AbortSignal
): Promise<RoutineEditorEvent> {
  try {
    const result =
      request.type === 'update'
        ? await taskApi.saveTask(request.request, signal)
        : await taskApi.restoreProgress(request.request, signal);
    if (result.type === 'saved') {
      return { type: 'createdTaskChangeSaved', task: result.savedTask.task };
    }

    if (result.type === 'restored') {
      return { type: 'createdTaskChangeSaved', task: result.task };
    }

    return { type: 'createdTaskChangeFailed', problem: { type: 'refused', change, title } };
  } catch {
    return { type: 'createdTaskChangeFailed', problem: { type: 'unconfirmed', change, title } };
  }
}

async function attemptArchiveChange(
  { request, change }: { request: RoutineIdRequest; change: UnconfirmedRoutineChange },
  signal: AbortSignal,
  send: RoutineEditorApiInterface['archiveRoutine']
): Promise<RoutineEditorEvent> {
  try {
    const result = await send(request, signal);
    return result.type === 'saved'
      ? { type: 'archiveSaved', routine: result.routine }
      : { type: 'archiveRefused', rejection: result.rejection };
  } catch {
    return { type: 'archiveUnconfirmed', change };
  }
}

function fromAttempt<Input>(attempt: AttemptRoutineEditorRequest<Input>) {
  return fromCallback<RoutineEditorEvent, Input>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}
