import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type { TaskIdRequest, UpdateTaskRequest } from '../task/task.domain';
import { parseTaskChanges, toTaskChanges, toTaskChangeErrors } from './task-changes.helpers';
import {
  type AttemptTaskEditorRequest,
  type DeleteTaskResult,
  initialTaskEditorContents,
  type LoadTaskResult,
  type SaveTaskResult,
  type TaskEditorApiInterface,
  type TaskEditorEffects,
  type TaskEditorEvent,
  type TaskEditorMachineTypes,
  type TaskEditorPieceInput,
  type UnconfirmedTaskChange,
} from './task-editor.domain';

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
    guards: { requestInvalid: isSubmittedRequestInvalid },
    actions: {
      fillTask: input => fillLoadedTask(effects, input),
      clearErrors: assign(toClearedContents),
      recordRequestErrors: assign(toRequestErrorContents),
      recordLastStepKept: assign({ stepsError: 'A task needs at least one step.' }),
      recordRequest: assign(toRequestContents),
      recordRefusal: assign(toRefusalContents),
      recordUnconfirmedChange: assign(toUnconfirmedContents),
    },
  }).createMachine({
    context: { ...initialTaskEditorContents, request: { id: request.id, title: '', steps: [] } },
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
          stepsChanged: { actions: 'clearErrors' },
          stepDeleteRefused: { actions: 'recordLastStepKept' },
          submitted: [
            { guard: 'requestInvalid', actions: 'recordRequestErrors' },
            { target: 'saving', actions: 'recordRequest' },
          ],
          deleteRequested: { target: 'confirmingDelete', actions: 'clearErrors' },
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
  assertEvent(event, ['titleChanged', 'stepsChanged', 'deleteRequested', 'retried']);
  return { titleError: null, stepsError: null, rejection: null, unconfirmedChange: null };
}

function isSubmittedRequestInvalid({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'submitted');
  const changes = parseTaskChanges(event.title, event.steps);
  return !changes.success;
}

function toRequestErrorContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'submitted');
  const changes = parseTaskChanges(event.title, event.steps);
  const errors = toTaskChangeErrors(changes.error?.issues ?? []);

  return { ...errors, rejection: null, unconfirmedChange: null };
}

function toRequestContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'submitted');
  const changes = toTaskChanges(event.title, event.steps);
  const request = { id: context.request.id, ...changes };

  return { request, titleError: null, stepsError: null, rejection: null, unconfirmedChange: null };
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

function createTaskEditorRequest<Request extends TaskIdRequest>(
  taskApi: TaskEditorApiInterface,
  attempt: AttemptTaskEditorRequest<Request>
) {
  return fromCallback<TaskEditorEvent, Request>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(taskApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskLoad(
  taskApi: TaskEditorApiInterface,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.getTask(request, signal);
    return toLoadEvent(result);
  } catch {
    return { type: 'loadFailed' };
  }
}

function toLoadEvent(result: LoadTaskResult): TaskEditorEvent {
  if (result.type === 'loaded') {
    return { type: 'loaded', task: result.task };
  }

  return { type: 'loadRefused', rejection: result.rejection };
}

async function attemptTaskSave(
  taskApi: TaskEditorApiInterface,
  request: UpdateTaskRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.saveTask(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent(result: SaveTaskResult): TaskEditorEvent {
  if (result.type === 'saved') {
    return { type: 'saved' };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}

async function attemptTaskDelete(
  taskApi: TaskEditorApiInterface,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.deleteTask(request, signal);
    return toDeleteEvent(result);
  } catch {
    return { type: 'deleteUnconfirmed' };
  }
}

function toDeleteEvent(result: DeleteTaskResult): TaskEditorEvent {
  if (result.type === 'deleted') {
    return { type: 'deleted' };
  }

  return { type: 'deleteRefused', rejection: result.rejection };
}
