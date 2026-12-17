import { fromCallback } from 'xstate';

import type { RoutineIdRequest, UpdateRoutineRequest } from '../routine/routine.domain';
import { taskTitleSchema } from '../task/task.domain';
import type {
  AttemptRoutineEditorRequest,
  RoutineEditorApis,
  RoutineEditorEvent,
} from './routine-editor.domain';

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
    deleteRoutine: fromAttempt<RoutineIdRequest>(async (request, signal) => {
      try {
        const result = await routineApi.deleteRoutine(request, signal);
        return result.type === 'deleted'
          ? { type: 'deleted' }
          : { type: 'deleteRefused', rejection: result.rejection };
      } catch {
        return { type: 'deleteUnconfirmed' };
      }
    }),
    createTask: fromAttempt<string>(async (title, signal) => {
      try {
        const request = { title: taskTitleSchema.parse(title) };
        const result = await taskApi.createTask(request, signal);
        return result.type === 'created'
          ? { type: 'taskCreated', task: result.task }
          : { type: 'taskCreateRefused', rejection: result.rejection };
      } catch {
        return { type: 'taskCreateUnconfirmed' };
      }
    }),
  };
}

function fromAttempt<Input>(attempt: AttemptRoutineEditorRequest<Input>) {
  return fromCallback<RoutineEditorEvent, Input>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}
