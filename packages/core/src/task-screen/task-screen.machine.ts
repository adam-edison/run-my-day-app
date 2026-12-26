import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Task } from '../task/task.domain';
import {
  initialTaskScreenContents,
  type TaskApiInterface,
  type TaskScreenEvent,
  type TaskScreenMachineTypes,
  type TaskScreenPieceInput,
} from './task-screen.domain';

export function createTaskScreenMachine(
  taskApi: TaskApiInterface,
  dayAndTimeApi: DayAndTimeHistoryApiInterface
) {
  return setup({
    types: {} as TaskScreenMachineTypes,
    actors: { loadTasks: createTaskLoadRequest(taskApi, dayAndTimeApi) },
    actions: { recordLoadedTasks: assign(toLoadedContents) },
  }).createMachine({
    context: initialTaskScreenContents,
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadTasks' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedTasks' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: { on: { refreshed: 'loading' } },
    },
  });
}

function toLoadedContents({ event }: TaskScreenPieceInput) {
  assertEvent(event, 'loaded');
  return { tasks: event.tasks, dayAndTimeHistory: event.dayAndTimeHistory };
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
