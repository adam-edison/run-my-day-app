import { assertEvent, fromCallback, fromPromise } from 'xstate';

import { hasView } from '../block-run/block-plan.helpers';
import { loadDayLists } from '../block-screen/block-lists.helpers';
import type { TaskEditorRejection } from '../task-editor/task-editor-api.domain';
import type { RoutineRunApis, RoutineRunPieceInput } from './routine-run.domain';
import type { RoutineRunEvent } from './routine-run-event.domain';
import { readFirstSave } from './routine-run-steps.helpers';
import type {
  InnerRunRecord,
  LoggedRunEnd,
  LoggedRunStart,
  RunLogApiInterface,
} from './run-record.domain';
import type { SaveNoteReason, StepSave } from './run-save.domain';
import type { RunContentResult, RunSource } from './run-source.domain';

export function createRoutineRunRequests(apis: RoutineRunApis) {
  return {
    loadContent: fromCallback<RoutineRunEvent, RunSource>(({ input, sendBack }) => {
      const controller = new AbortController();
      const answer = attemptContentLoad(apis, input, controller.signal);
      void answer.then(sendBack);

      return () => controller.abort();
    }),
    saveStep: fromCallback<RoutineRunEvent, StepSave>(({ input, sendBack }) => {
      const { signal } = new AbortController();
      const answer = attemptStepSave(apis.taskApi, input, signal);
      void answer.then(sendBack);
    }),
    recordRunStart: fromPromise<void, LoggedRunStart>(({ input }) =>
      attemptRecord(() => apis.runLogApi.recordRunStart(input))
    ),
    recordInnerRun: fromPromise<void, InnerRunRecord | undefined>(({ input }) =>
      attemptRecord(() => sendInnerRunRecord(apis.runLogApi, input))
    ),
    recordRunEnd: fromPromise<void, LoggedRunEnd>(({ input }) =>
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

async function attemptContentLoad(
  apis: RoutineRunApis,
  source: RunSource,
  signal: AbortSignal
): Promise<RoutineRunEvent> {
  try {
    const loading = loadContent(apis, source, signal);
    const history = apis.dayAndTimeApi.listDayAndTimeHistory(signal);
    const [result, dayAndTimeHistory] = await Promise.all([loading, history]);

    if (result.type === 'loaded') {
      return { type: 'loaded', content: result.content, dayAndTimeHistory };
    }

    return result.rejection === 'notFound' ? { type: 'loadRefused' } : { type: 'loadFailed' };
  } catch {
    return { type: 'loadFailed' };
  }
}

async function loadContent(
  { routineApi, taskApi, blockApis }: RoutineRunApis,
  source: RunSource,
  signal: AbortSignal
): Promise<RunContentResult> {
  if (source.type === 'routine') {
    const result = await routineApi.getRoutine({ id: source.id }, signal);

    if (result.type === 'rejected') {
      return result;
    }

    const { routine } = result;
    const content = { type: 'routine' as const, routine };

    if (!hasView(routine)) {
      return { type: 'loaded', content };
    }

    const lists = await loadDayLists(blockApis, signal);
    return { type: 'loaded', content: { ...content, lists } };
  }

  if (source.type === 'block') {
    return { type: 'rejected', rejection: 'notFound' };
  }

  const taskId = source.type === 'task' ? source.id : source.taskId;
  const result = await taskApi.getTask({ id: taskId }, signal);

  if (result.type === 'rejected') {
    return result;
  }

  const { task } = result;

  if (source.type === 'task') {
    return { type: 'loaded', content: { type: 'task', task } };
  }

  const step = task.steps.find(({ id }) => id === source.id);
  return step === undefined
    ? { type: 'rejected', rejection: 'notFound' }
    : { type: 'loaded', content: { type: 'step', task, step } };
}

async function attemptStepSave(
  taskApi: RoutineRunApis['taskApi'],
  save: StepSave,
  signal: AbortSignal
): Promise<RoutineRunEvent> {
  try {
    const result = await sendStepSave(taskApi, save, signal);
    return result.type === 'rejected'
      ? { type: 'saveRefused', reason: toSaveNoteReason(result.rejection) }
      : { type: 'saved' };
  } catch {
    return { type: 'saveRefused', reason: 'unconfirmed' };
  }
}

function sendStepSave(taskApi: RoutineRunApis['taskApi'], save: StepSave, signal: AbortSignal) {
  if (save.type === 'interruptStep') {
    return taskApi.interruptStep(save.request, signal);
  }

  return save.type === 'setStepReady'
    ? taskApi.setStepReady(save.request, signal)
    : taskApi.markStepDone(save.request, signal);
}
