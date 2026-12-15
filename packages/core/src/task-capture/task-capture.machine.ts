import { assertEvent, assign, setup } from 'xstate';

import type { CreateTaskRequest } from '../task/new-task.domain';
import type { TaskCreateApiInterface } from '../task/task.domain';
import {
  createTaskSaveRequest,
  isTitleInvalid,
  readTitleError,
  toCreateTaskRequest,
} from '../task/task-save.helpers';
import {
  initialTaskCaptureContents,
  type TaskCaptureEffects,
  type TaskCaptureMachineTypes,
  type TaskCapturePieceInput,
} from './task-capture.domain';

export function createTaskCaptureMachine(
  taskApi: TaskCreateApiInterface,
  effects: TaskCaptureEffects
) {
  return setup({
    types: {} as TaskCaptureMachineTypes,
    actors: { createTask: createTaskSaveRequest(taskApi) },
    guards: { titleInvalid: isSubmittedTitleInvalid },
    actions: {
      clearErrors: assign({ titleError: null, saveRejection: null }),
      recordTitleError: assign(toTitleErrorContents),
      recordRequest: assign(toRequestContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      closeCapture: () => effects.closeCapture(),
    },
  }).createMachine({
    context: initialTaskCaptureContents,
    initial: 'ready',
    states: {
      ready: {
        on: {
          titleChanged: { actions: 'clearErrors' },
          submitted: [
            { guard: 'titleInvalid', actions: 'recordTitleError' },
            { target: 'saving', actions: 'recordRequest' },
          ],
        },
      },
      saving: {
        invoke: { src: 'createTask', input: readRequest },
        on: {
          saved: 'saved',
          saveRefused: { target: 'ready', actions: 'recordSaveRefusal' },
          saveUnconfirmed: 'saveUnconfirmed',
        },
      },
      saved: { type: 'final', entry: 'closeCapture' },
      saveUnconfirmed: {},
    },
  });
}

function isSubmittedTitleInvalid({ event }: TaskCapturePieceInput): boolean {
  assertEvent(event, 'submitted');
  return isTitleInvalid(event.title);
}

function toTitleErrorContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'submitted');
  return { titleError: readTitleError(event.title) };
}

function toRequestContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'submitted');
  return { request: toCreateTaskRequest(event.title), saveRejection: null };
}

function toSaveRefusalContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
}

function readRequest({ context }: TaskCapturePieceInput): CreateTaskRequest {
  return context.request;
}
