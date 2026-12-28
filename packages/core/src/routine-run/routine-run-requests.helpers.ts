import { assertEvent, fromCallback, fromPromise } from 'xstate';

import type { TaskEditorRejection } from '../task-editor/task-editor-api.domain';
import type {
  RoutineRunApis,
  RoutineRunEvent,
  RoutineRunPieceInput,
  SaveNoteReason,
} from './routine-run.domain';
import type { StepSave } from './saved-run.domain';
import { readFirstSave } from './routine-run-steps.helpers';
import type {
  InnerRunRecord,
  RunEndRecord,
  RunLogApiInterface,
  RunStartRecord,
} from './run-record.domain';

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
    recordInnerRun: fromPromise<void, InnerRunRecord | undefined>(({ input }) =>
      attemptRecord(() => sendInnerRunRecord(apis.runLogApi, input))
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
  return step === undefined
    ? {}
    : { notes: [...context.notes, { stepTitle: step.stepTitle, reason }] };
}

export function writeRun(write: () => Promise<void>): void {
  void attemptRecord(write);
}

function toSaveNoteReason(rejection: TaskEditorRejection): SaveNoteReason {
  if (rejection === 'notFound') {
    return 'deleted';
  }

  return rejection === 'taskLocked' ? 'taskEnded' : 'refused';
}

async function sendInnerRunRecord(
  runLogApi: RunLogApiInterface,
  inner: InnerRunRecord | undefined
): Promise<void> {
  if (inner?.type === 'started') {
    await runLogApi.recordRunStart(inner.record);
  }

  if (inner?.type === 'ended') {
    await runLogApi.recordRunEnd(inner.record);
  }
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
    return result.type === 'rejected'
      ? { type: 'saveRefused', reason: toSaveNoteReason(result.rejection) }
      : { type: 'saved' };
  } catch {
    return { type: 'saveRefused', reason: 'unconfirmed' };
  }
}
