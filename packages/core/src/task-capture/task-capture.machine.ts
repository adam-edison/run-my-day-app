import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type { DayAndTimeHistoryApiInterface } from '../day-and-time/day-and-time.domain';
import type { CreateTaskRequest } from '../task/new-task.domain';
import type { TaskCreateApiInterface } from '../task/task.domain';
import {
  createTaskSaveRequest,
  isNewTaskInvalid,
  noNewTaskErrors,
  openSavedTask,
  readNewTaskErrors,
  toCreateTaskRequest,
} from '../task/task-save.helpers';
import {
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
      clearErrors: assign({ ...noNewTaskErrors, saveRejection: null }),
      recordDraftErrors: assign(toDraftErrorContents),
      recordRequest: assign(toRequestContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordDayAndTime: assign(toDayAndTimeContents),
      closeCapture: () => effects.closeCapture(),
      openTaskIfChosen: openSavedTask(effects.openTask),
    },
  }).createMachine({
    context: initialTaskCaptureContents,
    initial: 'ready',
    invoke: { src: 'loadDayAndTime' },
    on: { dayAndTimeLoaded: { actions: 'recordDayAndTime' } },
    states: {
      ready: {
        on: {
          draftChanged: { actions: 'clearErrors' },
          submitted: [
            { guard: 'draftInvalid', actions: 'recordDraftErrors' },
            { target: 'saving', actions: 'recordRequest' },
          ],
        },
      },
      saving: {
        invoke: { src: 'createTask', input: readRequest },
        on: {
          saved: { target: 'saved', actions: ['closeCapture', 'openTaskIfChosen'] },
          saveRefused: { target: 'ready', actions: 'recordSaveRefusal' },
          saveUnconfirmed: 'saveUnconfirmed',
        },
      },
      saved: { type: 'final' },
      saveUnconfirmed: {},
    },
  });
}

function isSubmittedDraftInvalid({ event }: TaskCapturePieceInput): boolean {
  assertEvent(event, 'submitted');
  return isNewTaskInvalid(event.draft);
}

function toDraftErrorContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'submitted');
  return readNewTaskErrors(event.draft);
}

function toRequestContents({ event }: TaskCapturePieceInput) {
  assertEvent(event, 'submitted');
  const request = toCreateTaskRequest(event.draft);
  return { request, opensTask: event.opensTask, saveRejection: null };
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
