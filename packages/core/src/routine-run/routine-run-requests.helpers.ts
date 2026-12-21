import { assertEvent, fromCallback, fromPromise } from 'xstate';

import type { TaskEditorRejection } from '../task-editor/task-editor.domain';
import type {
  RoutineRunApis,
  RoutineRunEvent,
  RoutineRunPieceInput,
  SaveNoteReason,
  StepSave,
} from './routine-run.domain';
import { isLoopedStep, readFirstSave } from './routine-run-steps.helpers';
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
      attemptRecord(() => apis.runLogApi.recordRunStart(input))
    ),
    recordRunEnd: fromPromise<void, RunEndRecord>(({ input }) =>
      attemptRecord(() => apis.runLogApi.recordRunEnd(input))
    ),
  };
}

export function toSaveRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'saveRefused');
  const { stepTitle } = readFirstSave(context);
  return { notes: [...context.notes, { stepTitle, reason: event.reason }] };
}

export function toStepRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'stepRefused');
  const step = context.steps.find(runStep => runStep.stepId === event.stepId);
  const reason = toSaveNoteReason(event.rejection);
  const isLooped = step !== undefined && isLoopedStep(step);
  return step === undefined || isLoopFoundDone(event.rejection, isLooped)
    ? {}
    : { notes: [...context.notes, { stepTitle: step.stepTitle, reason }] };
}

function isLoopFoundDone(rejection: TaskEditorRejection, isLooped: boolean): boolean {
  return isLooped && rejection === 'alreadyDone';
}

function toSaveNoteReason(rejection: TaskEditorRejection): SaveNoteReason {
  if (rejection === 'notFound') {
    return 'deleted';
  }

  return rejection === 'taskLocked' ? 'taskEnded' : 'refused';
}

async function attemptRecord(record: () => Promise<void>): Promise<void> {
  try {
    await record();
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
  save: StepSave,
  signal: AbortSignal
): Promise<RoutineRunEvent> {
  try {
    const result = await taskApi.markStepDone(save.request, signal);
    return result.type === 'rejected' && !isLoopFoundDone(result.rejection, save.isLooped)
      ? { type: 'saveRefused', reason: toSaveNoteReason(result.rejection) }
      : { type: 'saved' };
  } catch {
    return { type: 'saveRefused', reason: 'unconfirmed' };
  }
}
