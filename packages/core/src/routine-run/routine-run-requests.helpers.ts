import { fromCallback, fromPromise } from 'xstate';

import type { TaskEditorRejection } from '../task-editor/task-editor.domain';
import type {
  RoutineRunApis,
  RoutineRunEvent,
  SaveNoteReason,
  StepSave,
} from './routine-run.domain';
import type { RunEndRecord, RunStartRecord } from './run-record.domain';

export function createRoutineRunRequests(apis: RoutineRunApis) {
  return {
    loadRoutine: fromCallback<RoutineRunEvent, string>(({ input, sendBack }) => {
      const controller = new AbortController();
      const answer = attemptRoutineLoad(apis, input, controller.signal);
      void answer.then(sendBack);

      return () => controller.abort();
    }),
    saveStep: fromCallback<RoutineRunEvent, StepSave>(({ input, sendBack }) => {
      const { signal } = new AbortController();
      const answer = attemptStepSave(apis.taskApi, input, signal);
      void answer.then(sendBack);
    }),
    recordRunStart: fromPromise<void, RunStartRecord>(({ input }) =>
      attemptRecord(signal => apis.runLogApi.recordRunStart(input, signal))
    ),
    recordRunEnd: fromPromise<void, RunEndRecord>(({ input }) =>
      attemptRecord(signal => apis.runLogApi.recordRunEnd(input, signal))
    ),
  };
}

async function attemptRecord(record: (signal: AbortSignal) => Promise<void>): Promise<void> {
  const { signal } = new AbortController();

  try {
    await record(signal);
  } catch {
    return;
  }
}

async function attemptRoutineLoad(
  { routineApi, dayAndTimeApi }: RoutineRunApis,
  id: string,
  signal: AbortSignal
): Promise<RoutineRunEvent> {
  try {
    const loading = routineApi.getRoutine({ id }, signal);
    const history = dayAndTimeApi.listDayAndTimeHistory(signal);
    const [result, dayAndTimeHistory] = await Promise.all([loading, history]);

    if (result.type === 'loaded') {
      return { type: 'loaded', routine: result.routine, dayAndTimeHistory };
    }

    return result.rejection === 'notFound' ? { type: 'loadRefused' } : { type: 'loadFailed' };
  } catch {
    return { type: 'loadFailed' };
  }
}

async function attemptStepSave(
  taskApi: RoutineRunApis['taskApi'],
  { request }: StepSave,
  signal: AbortSignal
): Promise<RoutineRunEvent> {
  try {
    const result = await taskApi.markStepDone(request, signal);
    return result.type === 'markedDone'
      ? { type: 'saved' }
      : { type: 'saveRefused', reason: toSaveNoteReason(result.rejection) };
  } catch {
    return { type: 'saveRefused', reason: 'unconfirmed' };
  }
}

function toSaveNoteReason(rejection: TaskEditorRejection): SaveNoteReason {
  if (rejection === 'notFound') {
    return 'deleted';
  }

  return rejection === 'taskLocked' ? 'taskEnded' : 'refused';
}
