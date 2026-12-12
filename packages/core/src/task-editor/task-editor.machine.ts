import { assertEvent, assign, setup } from 'xstate';

import type { MarkStepDoneRequest, TaskIdRequest, UpdateTaskRequest } from '../task/task.domain';
import {
  attemptStepDone,
  attemptTaskDelete,
  attemptTaskLoad,
  attemptTaskSave,
  createTaskEditorRequest,
} from './task-editor-requests.helpers';
import { parseTaskChanges, toTaskChanges, toTaskChangeErrors } from './task-changes.helpers';
import {
  initialTaskEditorContents,
  type TaskEditorApiInterface,
  type TaskEditorEffects,
  type TaskEditorMachineTypes,
  type TaskEditorPieceInput,
  type UnconfirmedEventType,
  type UnconfirmedTaskChange,
} from './task-editor.domain';

const noFieldErrors = {
  titleError: null,
  notesError: null,
  stepsError: null,
  dueDateError: null,
  dueTimeError: null,
  repeatError: null,
  repeatEndsError: null,
};

const unconfirmedChangeByEvent: Record<UnconfirmedEventType, UnconfirmedTaskChange> = {
  saveUnconfirmed: 'save',
  markUnconfirmed: 'stepDone',
  deleteUnconfirmed: 'delete',
};

export function createTaskEditorMachine(
  taskApi: TaskEditorApiInterface,
  effects: TaskEditorEffects,
  { id }: TaskIdRequest
) {
  return setup({
    types: {} as TaskEditorMachineTypes,
    actors: {
      loadTask: createTaskEditorRequest(taskApi, attemptTaskLoad),
      saveTask: createTaskEditorRequest(taskApi, attemptTaskSave),
      markStepDone: createTaskEditorRequest(taskApi, attemptStepDone),
      deleteTask: createTaskEditorRequest(taskApi, attemptTaskDelete),
    },
    guards: { requestInvalid: isSubmittedRequestInvalid, changesUnsaved: hasUnsavedChanges },
    actions: {
      fillTask: input => fillLoadedTask(effects, input),
      applyStepDone: input => applyStepDone(effects, input),
      clearErrors: assign(toClearedContents),
      recordRequestErrors: assign(toRequestErrorContents),
      recordLastStepKept: assign({ stepsError: 'A task needs at least one step.' }),
      recordRequest: assign(toRequestContents),
      recordRefusal: assign(toRefusalContents),
      recordUnconfirmedChange: assign(toUnconfirmedContents),
    },
  }).createMachine({
    context: {
      ...initialTaskEditorContents,
      request: { id, title: '', steps: [], due: null, repeat: null },
    },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadTask', input: readTaskIdRequest },
        on: {
          loaded: { target: 'ready', actions: 'fillTask' },
          loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: { target: 'loading', actions: 'clearErrors' } } },
      ready: {
        on: {
          titleChanged: { actions: 'clearErrors' },
          statusChanged: { actions: 'clearErrors' },
          priorityChanged: { actions: 'clearErrors' },
          notesChanged: { actions: 'clearErrors' },
          stepsChanged: { actions: 'clearErrors' },
          dueChanged: { actions: 'clearErrors' },
          repeatChanged: { actions: 'clearErrors' },
          stepDeleteRefused: { actions: 'recordLastStepKept' },
          submitted: [
            { guard: 'requestInvalid', actions: 'recordRequestErrors' },
            { target: 'saving', actions: 'recordRequest' },
          ],
          stepDoneConfirmed: { target: 'markingStepDone', actions: 'clearErrors' },
          deleteRequested: { target: 'confirmingDelete', actions: 'clearErrors' },
          leaveRequested: [{ guard: 'changesUnsaved', target: 'confirmingLeave' }, 'done'],
        },
      },
      confirmingLeave: {
        on: {
          leaveCanceled: 'ready',
          changesDiscarded: 'done',
          submitted: [
            { guard: 'requestInvalid', target: 'ready', actions: 'recordRequestErrors' },
            { target: 'saving', actions: 'recordRequest' },
          ],
        },
      },
      saving: {
        invoke: { src: 'saveTask', input: readRequest },
        on: {
          saved: 'done',
          saveRefused: { target: 'ready', actions: 'recordRefusal' },
          saveUnconfirmed: { target: 'ready', actions: 'recordUnconfirmedChange' },
        },
      },
      markingStepDone: {
        invoke: { src: 'markStepDone', input: readStepDoneRequest },
        on: {
          stepMarkedDone: { target: 'ready', actions: 'applyStepDone' },
          markRefused: { target: 'ready', actions: 'recordRefusal' },
          markUnconfirmed: { target: 'ready', actions: 'recordUnconfirmedChange' },
        },
      },
      confirmingDelete: {
        on: { deleteCanceled: 'ready', deleteConfirmed: 'deleting' },
      },
      deleting: {
        invoke: { src: 'deleteTask', input: readTaskIdRequest },
        on: {
          deleted: 'done',
          deleteRefused: { target: 'ready', actions: 'recordRefusal' },
          deleteUnconfirmed: { target: 'ready', actions: 'recordUnconfirmedChange' },
        },
      },
      done: { type: 'final' },
    },
  });
}

function fillLoadedTask(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'loaded');
  effects.fillTask(event.task);
}

function applyStepDone(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'stepMarkedDone');
  effects.applyStepDone(event.task);
}

function toClearedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'titleChanged',
    'statusChanged',
    'priorityChanged',
    'notesChanged',
    'stepsChanged',
    'dueChanged',
    'repeatChanged',
    'stepDoneConfirmed',
    'deleteRequested',
    'retried',
  ]);
  return { ...noFieldErrors, rejection: null, unconfirmedChange: null };
}

function hasUnsavedChanges({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'leaveRequested');
  return event.hasChanges;
}

function isSubmittedRequestInvalid({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'submitted');
  const changes = parseTaskChanges(event.draft);
  return !changes.success;
}

function toRequestErrorContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'submitted');
  const changes = parseTaskChanges(event.draft);
  const errors = toTaskChangeErrors(changes.error?.issues ?? []);

  return { ...errors, rejection: null, unconfirmedChange: null };
}

function toRequestContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'submitted');
  const changes = toTaskChanges(event.draft);
  const request = { id: context.request.id, ...changes };

  return { request, ...noFieldErrors, rejection: null, unconfirmedChange: null };
}

function toRefusalContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused', 'markRefused', 'deleteRefused']);
  return { rejection: event.rejection };
}

function toUnconfirmedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['saveUnconfirmed', 'markUnconfirmed', 'deleteUnconfirmed']);
  return { unconfirmedChange: unconfirmedChangeByEvent[event.type] };
}

function readRequest({ context }: TaskEditorPieceInput): UpdateTaskRequest {
  return context.request;
}

function readStepDoneRequest({ context, event }: TaskEditorPieceInput): MarkStepDoneRequest {
  assertEvent(event, 'stepDoneConfirmed');
  const { stepId, timeSpentSeconds } = event;
  return { id: context.request.id, stepId, timeSpentSeconds };
}

function readTaskIdRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.request.id };
}
