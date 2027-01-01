import { assign, setup } from 'xstate';

import {
  createTaskListLoadRequest,
  hasMoreTasks,
  toListLoad,
  toLoadedContext,
  toLongerRowCount,
  toMoreLoad,
  toQueriedContext,
  toRevealedContext,
} from './task-list-load.helpers';
import {
  initialTaskScreenContext,
  type TaskListApiInterface,
  type TaskScreenMachineTypes,
} from './task-screen.domain';

export function createTaskScreenMachine(taskListApi: TaskListApiInterface) {
  return setup({
    types: {} as TaskScreenMachineTypes,
    actors: { loadTaskList: createTaskListLoadRequest(taskListApi) },
    guards: { hasMoreTasks },
    actions: {
      recordQuery: assign(toQueriedContext),
      recordRevealedRow: assign(toRevealedContext),
      recordLoadedTasks: assign(toLoadedContext),
      recordLongerRowCount: assign(toLongerRowCount),
    },
  }).createMachine({
    context: initialTaskScreenContext,
    initial: 'waiting',
    on: {
      queried: { target: '.loading', reenter: true, actions: 'recordQuery' },
      rowRevealed: { target: '.loading', reenter: true, actions: 'recordRevealedRow' },
    },
    states: {
      waiting: {},
      loading: {
        invoke: { src: 'loadTaskList', input: toListLoad },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedTasks' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
          moreRequested: [
            {
              guard: 'hasMoreTasks',
              target: 'loading',
              reenter: true,
              actions: 'recordLongerRowCount',
            },
            { actions: 'recordLongerRowCount' },
          ],
        },
      },
      loadingMore: {
        invoke: { src: 'loadTaskList', input: toMoreLoad },
        on: {
          moreLoaded: { target: 'ready', actions: 'recordLoadedTasks' },
          loadFailed: 'loadFailed',
          refreshed: 'loading',
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: {
        on: {
          refreshed: 'loading',
          moreRequested: [
            {
              guard: 'hasMoreTasks',
              target: 'loadingMore',
              actions: 'recordLongerRowCount',
            },
            { actions: 'recordLongerRowCount' },
          ],
        },
      },
    },
  });
}
