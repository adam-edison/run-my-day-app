import { assertEvent, assign, enqueueActions, fromCallback, setup } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Task } from '../task/task.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import {
  initialTaskScreenContents,
  type TaskApiInterface,
  type TaskScreenEffects,
  type TaskScreenEvent,
  type TaskScreenMachineTypes,
  type TaskScreenPieceInput,
} from './task-screen.domain';
import {
  createTaskSaveRequest,
  isTitleInvalid,
  readTitleError,
  toCreateTaskRequest,
} from '../task/task-save.helpers';

export function createTaskScreenMachine(
  taskApi: TaskApiInterface,
  dayAndTimeApi: DayAndTimeHistoryApiInterface,
  effects: TaskScreenEffects
) {
  return setup({
    types: {} as TaskScreenMachineTypes,
    actors: {
      loadTasks: createTaskLoadRequest(taskApi, dayAndTimeApi),
      createTask: createTaskSaveRequest(taskApi),
    },
    guards: { titleInvalid: isSubmittedTitleInvalid },
    actions: {
      recordLoadedTasks: assign(toLoadedContents),
      clearTitleErrors: assign(toClearedContents),
      recordTitleError: assign(toTitleErrorContents),
      recordRequest: assign(toRequestContents),
      recordSavedTask: assign(toSavedContents),
      recordUnconfirmedRequest: assign(({ context }) => ({ unconfirmedRequest: context.request })),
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
          saveUnconfirmed: {
            target: 'saveUnconfirmed',
            actions: ['recordUnconfirmedRequest', 'refreshIfPending'],
          },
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

function toRequestContents({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, 'submitted');
  const request = toCreateTaskRequest(event.title, event.operationId);
  const { unconfirmedRequest } = context;
  const isRetry = unconfirmedRequest?.title === request.title;
  return { request: isRetry ? unconfirmedRequest : request, saveRejection: null };
}

function toSavedContents({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, 'saved');
  const tasks = mergeTask(context.tasks, event.task);
  return { tasks, titleError: null, unconfirmedRequest: null };
}

function toSaveRefusalContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
}

function readRequest({ context }: TaskScreenPieceInput): CreateTaskRequest {
  return context.request;
}

function createTaskLoadRequest(
  taskApi: TaskApiInterface,
  dayAndTimeApi: DayAndTimeHistoryApiInterface
) {
  return fromCallback<TaskScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskLoad(taskApi, dayAndTimeApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskLoad(
  taskApi: TaskApiInterface,
  dayAndTimeApi: DayAndTimeHistoryApiInterface,
  signal: AbortSignal
): Promise<TaskScreenEvent> {
  try {
    const taskList = taskApi.listTasks(signal);
    const history = dayAndTimeApi.listDayAndTimeHistory(signal);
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
