import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type { DayAndTimeHistoryApiInterface } from '../day-and-time/day-and-time.domain';
import type { CreateTaskRequest, TaskCreateApiInterface } from '../task/task-create.domain';
import {
  createTaskSaveRequest,
  isNewTaskInvalid,
  noNewTaskErrors,
  readNewTaskErrors,
  toCreateTaskRequest,
  toRetryRequest,
} from '../task/task-save.helpers';
import {
  type CapturedTask,
  initialTaskCaptureContents,
  type TaskCaptureEffects,
  type TaskCaptureEvent,
  type TaskCaptureMachineTypes,
  type TaskCapturePieceInput,
} from './task-capture.domain';

export function createTaskCaptureMachine(
  taskApi: TaskCreateApiInterface,
  dayAndTimeApi: DayAndTimeHistoryApiInterface,
  effects: TaskCaptureEffects
) {
  return setup({
    types: {} as TaskCaptureMachineTypes,
    actors: {
      createTask: createTaskSaveRequest(taskApi),
      loadDayAndTime: createDayAndTimeLoadRequest(dayAndTimeApi),
    },
    guards: { draftInvalid: isSubmittedDraftInvalid },
    actions: {
      clearErrors: assign(noCaptureErrors),
      recordDraftErrors: assign(toDraftErrorContents),
      recordRequest: assign(toRequestContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordDayAndTime: assign(toDayAndTimeContents),
      recordUnconfirmedSave: assign(toUnconfirmedContents),
      forgetUnconfirmedSave: assign({ unconfirmedRequest: null }),
      finishCapture: input => {
        const task = toCapturedTask(input);
        effects.finishCapture(task);
      },
      refreshTasks: () => effects.refreshTasks(),
    },
  }).createMachine({
    context: initialTaskCaptureContents,
    type: 'parallel',
    states: {
      dayAndTime: {
        initial: 'waiting',
        on: { opened: '.loading' },
        states: {
          waiting: {},
          loading: {
            invoke: { src: 'loadDayAndTime' },
            on: { dayAndTimeLoaded: { target: 'waiting', actions: 'recordDayAndTime' } },
          },
        },
      },
      save: {
        initial: 'ready',
        states: {
          ready: {
            on: {
              draftChanged: { actions: 'clearErrors' },
              submitted: [
                { guard: 'draftInvalid', actions: 'recordDraftErrors' },
                { target: 'saving', actions: ['clearErrors', 'recordRequest'] },
              ],
            },
          },
          saving: {
            invoke: { src: 'createTask', input: readRequest },
            on: {
              saved: { target: 'ready', actions: ['forgetUnconfirmedSave', 'finishCapture'] },
              saveRefused: { target: 'ready', actions: 'recordSaveRefusal' },
              saveUnconfirmed: {
                target: 'ready',
                actions: ['recordUnconfirmedSave', 'refreshTasks'],
              },
            },
          },
        },
      },
    },
  });
}

const noCaptureErrors = { ...noNewTaskErrors, saveRejection: null, isSaveUnconfirmed: false };

function isSubmittedDraftInvalid({ event }: TaskCapturePieceInput): boolean {
  assertEvent(event, 'submitted');
  return isNewTaskInvalid(event.draft);
}

function toDraftErrorContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'submitted');
  return readNewTaskErrors(event.draft);
}

function toRequestContents({ context, event }: TaskCapturePieceInput) {
  assertEvent(event, 'submitted');
  const request = toCreateTaskRequest(event.draft, event.operationId);
  return {
    request: toRetryRequest(context.unconfirmedRequest, request),
    isEditorWanted: event.isEditorWanted,
  };
}

function toUnconfirmedContents({ context }: TaskCapturePieceInput) {
  return { unconfirmedRequest: context.request, isSaveUnconfirmed: true };
}

function toCapturedTask({ context, event }: TaskCapturePieceInput): CapturedTask {
  assertEvent(event, 'saved');
  return { id: event.task.id, isEditorWanted: context.isEditorWanted };
}

function toSaveRefusalContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
}

function toDayAndTimeContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'dayAndTimeLoaded');
  return { dayAndTimeHistory: event.dayAndTimeHistory };
}

function readRequest({ context }: TaskCapturePieceInput): CreateTaskRequest {
  return context.request;
}

function createDayAndTimeLoadRequest(dayAndTimeApi: DayAndTimeHistoryApiInterface) {
  return fromCallback<TaskCaptureEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = dayAndTimeApi.listDayAndTimeHistory(controller.signal);
    void answer
      .then(dayAndTimeHistory => sendBack({ type: 'dayAndTimeLoaded', dayAndTimeHistory }))
      .catch(() => undefined);

    return () => controller.abort();
  });
}
