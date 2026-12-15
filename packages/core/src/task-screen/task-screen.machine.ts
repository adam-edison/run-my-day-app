import { assertEvent, assign, enqueueActions, fromCallback, setup } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { CreateTaskRequest } from '../task/new-task.domain';
import type { Task } from '../task/task.domain';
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
  isNewTaskInvalid,
  noNewTaskErrors,
  openSavedTask,
  readNewTaskErrors,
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
    guards: { draftInvalid: isSubmittedDraftInvalid },
    actions: {
      recordLoadedTasks: assign(toLoadedContents),
      clearDraftErrors: assign({ ...noNewTaskErrors, saveRejection: null }),
      recordDraftErrors: assign(toDraftErrorContents),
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
      clearDraft: () => effects.clearDraft(),
      openTaskIfChosen: openSavedTask(effects.openTask),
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
          draftChanged: { actions: 'clearDraftErrors' },
          submitted: [
            { guard: 'draftInvalid', actions: 'recordDraftErrors' },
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
            actions: ['recordSavedTask', 'clearDraft', 'openTaskIfChosen', 'refreshIfPending'],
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

function isSubmittedDraftInvalid({ event }: TaskScreenPieceInput): boolean {
  assertEvent(event, 'submitted');
  return isNewTaskInvalid(event.draft);
}

function toDraftErrorContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'submitted');
  return readNewTaskErrors(event.draft);
}

function toRequestContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'submitted');
  const request = toCreateTaskRequest(event.draft);
  return { request, opensTask: event.opensTask, saveRejection: null };
}

function toSavedContents({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, 'saved');
  const tasks = mergeTask(context.tasks, event.task);
  return { tasks, ...noNewTaskErrors };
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
