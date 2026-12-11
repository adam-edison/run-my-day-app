import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { type TaskIdRequest, type UpdateTaskRequest, taskTitleSchema } from '../task/task.domain';
import {
  type AttemptTaskEditorRequest,
  type DeleteTaskResult,
  initialTaskEditorContents,
  type LoadTaskResult,
  type RenameTaskResult,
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
      renameTask: createTaskEditorRequest(taskApi, attemptTaskSave),
      deleteTask: createTaskEditorRequest(taskApi, attemptTaskDelete),
    },
    guards: { titleInvalid: isSubmittedTitleInvalid },
    actions: {
      fillTitle: input => fillLoadedTitle(effects, input),
      clearErrors: assign(toClearedContents),
      recordTitleError: assign(toTitleErrorContents),
      recordRequest: assign(toRequestContents),
      recordRefusal: assign(toRefusalContents),
      recordUnconfirmedChange: assign(toUnconfirmedContents),
    },
  }).createMachine({
    context: { ...initialTaskEditorContents, request: { id: request.id, title: '' } },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadTask', input: readTaskIdRequest },
        on: {
          loaded: { target: 'ready', actions: 'fillTitle' },
          loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: { target: 'loading', actions: 'clearErrors' } } },
      ready: {
        on: {
          titleChanged: { actions: 'clearErrors' },
          submitted: [
            { guard: 'titleInvalid', actions: 'recordTitleError' },
            { target: 'saving', actions: 'recordRequest' },
          ],
          deleteRequested: { target: 'confirmingDelete', actions: 'clearErrors' },
        },
      },
      saving: {
        invoke: { src: 'renameTask', input: readRequest },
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

function fillLoadedTitle(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'loaded');
  effects.fillTitle(event.task.title);
}

function toClearedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['titleChanged', 'deleteRequested', 'retried']);
  return { titleError: null, rejection: null, unconfirmedChange: null };
}

function isSubmittedTitleInvalid({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'submitted');
  const title = taskTitleSchema.safeParse(event.title);
  return !title.success;
}

function toTitleErrorContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'submitted');
  const title = taskTitleSchema.safeParse(event.title);
  const message = title.error?.issues[0]?.message ?? 'Enter a valid title.';

  return { titleError: message, rejection: null, unconfirmedChange: null };
}

function toRequestContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'submitted');
  const title = taskTitleSchema.parse(event.title);
  const request = { id: context.request.id, title };

  return { request, titleError: null, rejection: null, unconfirmedChange: null };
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
    const result = await taskApi.renameTask(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent(result: RenameTaskResult): TaskEditorEvent {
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
