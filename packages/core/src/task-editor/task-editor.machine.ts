import { assertEvent, assign, setup } from 'xstate';

import type { TaskIdRequest, UpdateTaskRequest } from '../task/task.domain';
import {
  attemptTaskDelete,
  attemptTaskLoad,
  attemptTaskSave,
  createTaskEditorRequest,
} from './task-editor-requests.helpers';
import { parseTaskChanges, toTaskChanges, toTaskChangeErrors } from './task-changes.helpers';
import { toAllSelected, toToggledSelection } from './task-editor-selection.helpers';
import {
  initialTaskEditorContents,
  type TaskEditorApiInterface,
  type TaskEditorEffects,
  type TaskEditorMachineTypes,
  type TaskEditorPieceInput,
  type UnconfirmedTaskChange,
} from './task-editor.domain';

const noFieldErrors = {
  titleError: null,
  stepsError: null,
  dueDateError: null,
  dueTimeError: null,
};

export function createTaskEditorMachine(
  taskApi: TaskEditorApiInterface,
  effects: TaskEditorEffects,
  request: TaskIdRequest
) {
  return setup({
    types: {} as TaskEditorMachineTypes,
    actors: {
      loadTask: createTaskEditorRequest(taskApi, attemptTaskLoad),
      saveTask: createTaskEditorRequest(taskApi, attemptTaskSave),
      deleteTask: createTaskEditorRequest(taskApi, attemptTaskDelete),
    },
    guards: {
      requestInvalid: isSubmittedRequestInvalid,
      changesUnsaved: hasUnsavedChanges,
    },
    actions: {
      fillTask: input => fillLoadedTask(effects, input),
      clearErrors: assign(toClearedContents),
      recordRequestErrors: assign(toRequestErrorContents),
      recordLastStepKept: assign({ stepsError: 'A task needs at least one step.' }),
      recordRequest: assign(toRequestContents),
      recordRefusal: assign(toRefusalContents),
      recordUnconfirmedChange: assign(toUnconfirmedContents),
      clearSelection: assign({ selectedKeys: [] }),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
      copySteps: input => copyEventSteps(effects, input),
    },
  }).createMachine({
    context: {
      ...initialTaskEditorContents,
      request: { id: request.id, title: '', steps: [], due: null },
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
        initial: 'editing',
        on: {
          titleChanged: { actions: 'clearErrors' },
          dueChanged: { actions: 'clearErrors' },
          submitted: [
            { guard: 'requestInvalid', actions: 'recordRequestErrors' },
            { target: 'saving', actions: 'recordRequest' },
          ],
          deleteRequested: { target: 'confirmingDelete', actions: 'clearErrors' },
          leaveRequested: [{ guard: 'changesUnsaved', target: 'confirmingLeave' }, 'done'],
        },
        states: {
          editing: {
            on: {
              stepsChanged: { actions: 'clearErrors' },
              dragStarted: 'dragging',
              selectStarted: { target: 'selecting', actions: 'clearSelection' },
            },
          },
          dragging: { on: { dragEnded: 'editing' } },
          selecting: {
            on: {
              stepToggled: { actions: 'toggleSelection' },
              allSelected: { actions: 'selectAll' },
              noneSelected: { actions: 'clearSelection' },
              copied: { actions: 'copySteps' },
              pasted: { actions: 'clearErrors' },
              stepsDeleted: { actions: ['clearSelection', 'clearErrors'] },
              stepDeleteRefused: { actions: 'recordLastStepKept' },
              selectEnded: { target: 'editing', actions: 'clearSelection' },
            },
          },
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

function toClearedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'titleChanged',
    'stepsChanged',
    'dueChanged',
    'deleteRequested',
    'retried',
    'pasted',
    'stepsDeleted',
  ]);
  return { ...noFieldErrors, rejection: null, unconfirmedChange: null };
}

function copyEventSteps(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'copied');
  effects.copySteps(event.steps);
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
  assertEvent(event, ['loadRefused', 'saveRefused', 'deleteRefused']);
  return { rejection: event.rejection };
}

function toUnconfirmedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['saveUnconfirmed', 'deleteUnconfirmed']);
  const unconfirmedChange: UnconfirmedTaskChange =
    event.type === 'saveUnconfirmed' ? 'save' : 'delete';

  return { unconfirmedChange };
}

function readRequest({ context }: TaskEditorPieceInput): UpdateTaskRequest {
  return context.request;
}

function readTaskIdRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.request.id };
}
