import { fromCallback } from 'xstate';

import type { RoutineIdRequest, UpdateRoutineRequest } from '../routine/routine.domain';
import { toCreateTaskRequest } from '../task/task-save.helpers';
import type {
  AttemptRoutineEditorRequest,
  RoutineEditorApis,
  RoutineEditorEvent,
} from './routine-editor.domain';

export function createRoutineEditorRequests({ routineApi, taskApi }: RoutineEditorApis) {
  return {
    loadRoutine: fromAttempt<RoutineIdRequest>(async (request, signal) => {
      try {
        const loading = routineApi.getRoutine(request, signal);
        const listing = taskApi.listTasks(signal);
        const [result, tasks] = await Promise.all([loading, listing]);
        return result.type === 'loaded'
          ? { type: 'loaded', routine: result.routine, tasks }
          : { type: 'loadRefused', rejection: result.rejection };
      } catch {
        return { type: 'loadFailed' };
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
    createTask: fromAttempt<string>(async (title, signal) => {
      try {
        const request = toCreateTaskRequest(title);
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
