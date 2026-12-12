import { assertEvent, assign, enqueueActions, fromCallback, setup } from 'xstate';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import { loadOrSaveFirstSettings } from '../day-and-time-screen/first-use-settings.helpers';
import type { CreateTaskRequest, Task } from '../task/task.domain';
import {
  initialTaskScreenContents,
  type TaskScreenEffects,
  type TaskScreenEvent,
  type TaskScreenInput,
  type TaskScreenMachineTypes,
  type TaskScreenPieceInput,
} from './task-screen.domain';
import {
  createTaskSaveRequest,
  isTitleInvalid,
  readTitleError,
  toCreateTaskRequest,
} from '../task/task-save.helpers';

export function createTaskScreenMachine(input: TaskScreenInput, effects: TaskScreenEffects) {
  const { taskApi } = input;

  return setup({
    types: {} as TaskScreenMachineTypes,
    actors: {
      loadTasks: createTaskLoadRequest(input),
      createTask: createTaskSaveRequest(taskApi),
    },
    guards: { titleInvalid: isSubmittedTitleInvalid },
    actions: {
      recordLoadedTasks: assign(toLoadedContents),
      clearTitleErrors: assign(toClearedContents),
      recordTitleError: assign(toTitleErrorContents),
      recordRequest: assign(toRequestContents),
      recordSavedTask: assign(toSavedContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      deferRefresh: assign({ refreshPending: true }),
      clearPendingRefresh: assign({ refreshPending: false }),
      refreshIfPending: enqueueActions(({ context, enqueue }) => {
        if (context.refreshPending) {
          enqueue.raise({ type: 'refreshed' });
        }
      }),
      clearTitle: () => effects.clearTitle(),
    },
  }).createMachine({
    context: initialTaskScreenContents,
    initial: 'loading',
    states: {
      loading: {
        entry: 'clearPendingRefresh',
        invoke: { src: 'loadTasks' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedTasks' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: {
        on: {
          refreshed: 'loading',
          titleChanged: { actions: 'clearTitleErrors' },
          submitted: [
            { guard: 'titleInvalid', actions: 'recordTitleError' },
            { target: 'saving', actions: 'recordRequest' },
          ],
        },
      },
      saving: {
        invoke: { src: 'createTask', input: readRequest },
        on: {
          refreshed: { actions: 'deferRefresh' },
          saved: {
            target: 'ready',
            actions: ['recordSavedTask', 'clearTitle', 'refreshIfPending'],
          },
          saveRefused: { target: 'ready', actions: ['recordSaveRefusal', 'refreshIfPending'] },
          saveUnconfirmed: { target: 'saveUnconfirmed', actions: 'refreshIfPending' },
        },
      },
      saveUnconfirmed: { on: { refreshed: 'loading' } },
    },
  });
}

function toLoadedContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'loaded');
  return { tasks: event.tasks, dayAndTimeHistory: event.dayAndTimeHistory };
}

function toClearedContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'titleChanged');
  return { titleError: null, saveRejection: null };
}

function isSubmittedTitleInvalid({ event }: TaskScreenPieceInput): boolean {
  assertEvent(event, 'submitted');
  return isTitleInvalid(event.title);
}

function toTitleErrorContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'submitted');
  return { titleError: readTitleError(event.title) };
}

function toRequestContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'submitted');
  return { request: toCreateTaskRequest(event.title), saveRejection: null };
}

function toSavedContents({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, 'saved');
  const tasks = mergeTask(context.tasks, event.task);
  return { tasks, titleError: null };
}

function toSaveRefusalContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
}

function readRequest({ context }: TaskScreenPieceInput): CreateTaskRequest {
  return context.request;
}

function createTaskLoadRequest(input: TaskScreenInput) {
  return fromCallback<TaskScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskLoad(input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskLoad(
  { taskApi, dayAndTimeApi, deviceTimeZone }: TaskScreenInput,
  signal: AbortSignal
): Promise<TaskScreenEvent> {
  try {
    const taskList = taskApi.listTasks(signal);
    const history = loadOrSaveFirstSettings({ dayAndTimeApi, deviceTimeZone, signal });
    const [tasks, dayAndTimeHistory] = await Promise.all([taskList, history]);
    return toLoadedEvent(tasks, dayAndTimeHistory);
  } catch {
    return { type: 'loadFailed' };
  }
}

function toLoadedEvent(tasks: Task[], dayAndTimeHistory: DayAndTimeVersion[]): TaskScreenEvent {
  return { type: 'loaded', tasks, dayAndTimeHistory };
}

function mergeTask(tasks: Task[], savedTask: Task): Task[] {
  const alreadySaved = tasks.some(task => task.id === savedTask.id);

  if (alreadySaved) {
    return tasks.map(task => (task.id === savedTask.id ? savedTask : task));
  }

  return [...tasks, savedTask];
}
