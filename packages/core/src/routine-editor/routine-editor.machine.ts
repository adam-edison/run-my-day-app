import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type { Routine, RoutineIdRequest, UpdateRoutineRequest } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import { confirmingLeaveState } from '../editor-leave/editor-leave.machine';
import { toRoutineCycleMessage } from '../routine/routine-cycle.helpers';
import { findDraftCycle, parseRoutineChanges, toRoutineChanges } from './routine-changes.helpers';
import type {
  LoadRoutineResult,
  RoutineEditorApis,
  RoutineEditorContext,
  RoutineEditorEffects,
  RoutineEditorEvent,
  RoutineEditorMachineTypes,
  RoutineEditorPieceInput,
  SaveRoutineResult,
} from './routine-editor.domain';

const clearedContents = {
  nameError: null,
  entriesError: null,
  rejection: null,
  isSaveUnconfirmed: false,
};

export function createRoutineEditorMachine(
  apis: RoutineEditorApis,
  effects: RoutineEditorEffects,
  request: RoutineIdRequest
) {
  const initialContext: RoutineEditorContext = {
    ...clearedContents,
    request: { id: request.id, name: '', entries: [] },
  };

  return setup({
    types: {} as RoutineEditorMachineTypes,
    actors: {
      loadRoutine: createLoadRequest(apis),
      saveRoutine: createSaveRequest(apis),
    },
    guards: { requestInvalid: isSubmittedRequestInvalid, changesUnsaved: hasUnsavedChanges },
    actions: {
      fillRoutine: input => fillLoadedRoutine(effects, input),
      clearErrors: assign(clearedContents),
      recordRequestErrors: assign(toRequestErrorContents),
      recordRequest: assign(toRequestContents),
      recordRefusal: assign(toRefusalContents),
      recordCycle: assign(toCycleContents),
      recordSaveUnconfirmed: assign({ isSaveUnconfirmed: true }),
    },
  }).createMachine({
    context: initialContext,
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadRoutine', input: readRoutineIdRequest },
        on: {
          loaded: { target: 'ready', actions: 'fillRoutine' },
          loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: { target: 'loading', actions: 'clearErrors' } } },
      ready: {
        on: {
          nameChanged: { actions: 'clearErrors' },
          entriesChanged: { actions: 'clearErrors' },
          submitted: [
            { guard: 'requestInvalid', actions: 'recordRequestErrors' },
            { target: 'saving', actions: 'recordRequest' },
          ],
          leaveRequested: [{ guard: 'changesUnsaved', target: 'confirmingLeave' }, 'done'],
        },
      },
      confirmingLeave: confirmingLeaveState,
      saving: {
        invoke: { src: 'saveRoutine', input: readRequest },
        on: {
          saved: 'done',
          saveRefused: { target: 'ready', actions: 'recordRefusal' },
          containsItself: { target: 'ready', actions: 'recordCycle' },
          saveUnconfirmed: { target: 'ready', actions: 'recordSaveUnconfirmed' },
        },
      },
      done: { type: 'final' },
    },
  });
}

function fillLoadedRoutine(effects: RoutineEditorEffects, { event }: RoutineEditorPieceInput) {
  assertEvent(event, 'loaded');
  effects.fillRoutine(event.routine, event.tasks, event.routines);
}

function hasUnsavedChanges({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'leaveRequested');
  return event.hasChanges;
}

function isSubmittedRequestInvalid({ context, event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'submitted');
  const changes = parseRoutineChanges(event);
  const cycle = findDraftCycle(context.request.id, event);
  return !changes.success || cycle.length > 0;
}

function toRequestErrorContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'submitted');
  const changes = parseRoutineChanges(event);
  const nameIssue = changes.error?.issues.find(issue => issue.path[0] === 'name');
  const cycle = findDraftCycle(context.request.id, event);

  return {
    ...clearedContents,
    nameError: nameIssue?.message ?? null,
    entriesError: cycle.length === 0 ? null : toRoutineCycleMessage(cycle),
  };
}

function toRequestContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'submitted');
  const changes = toRoutineChanges(event);
  const request = { id: context.request.id, ...changes };

  return { ...clearedContents, request };
}

function toRefusalContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused']);
  return { rejection: event.rejection };
}

function toCycleContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'containsItself');
  return { entriesError: event.message };
}

function readRequest({ context }: RoutineEditorPieceInput): UpdateRoutineRequest {
  return context.request;
}

function readRoutineIdRequest({ context }: RoutineEditorPieceInput): RoutineIdRequest {
  return { id: context.request.id };
}

function createLoadRequest(apis: RoutineEditorApis) {
  return fromCallback<RoutineEditorEvent, RoutineIdRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptRoutineLoad(apis, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

function createSaveRequest(apis: RoutineEditorApis) {
  return fromCallback<RoutineEditorEvent, UpdateRoutineRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptRoutineSave(apis, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptRoutineLoad(
  { routineApi, taskApi }: RoutineEditorApis,
  request: RoutineIdRequest,
  signal: AbortSignal
): Promise<RoutineEditorEvent> {
  try {
    const [result, tasks, routines] = await Promise.all([
      routineApi.getRoutine(request, signal),
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
    ]);
    return toLoadEvent(result, tasks, routines);
  } catch {
    return { type: 'loadFailed' };
  }
}

async function attemptRoutineSave(
  { routineApi }: RoutineEditorApis,
  request: UpdateRoutineRequest,
  signal: AbortSignal
): Promise<RoutineEditorEvent> {
  try {
    const result = await routineApi.saveRoutine(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toLoadEvent(
  result: LoadRoutineResult,
  tasks: Task[],
  routines: Routine[]
): RoutineEditorEvent {
  if (result.type === 'loaded') {
    const { routine } = result;
    const otherRoutines = routines.filter(other => other.id !== routine.id);
    return { type: 'loaded', routine, tasks, routines: otherRoutines };
  }

  return { type: 'loadRefused', rejection: result.rejection };
}

function toSaveEvent(result: SaveRoutineResult): RoutineEditorEvent {
  if (result.type === 'saved' || result.type === 'containsItself') {
    return result;
  }

  return { type: 'saveRefused', rejection: result.rejection };
}
