import { assign, setup } from 'xstate';

import { createTaskMenuRequest, sendMenuChange, sendMenuUndo } from './task-menu-requests.helpers';
import {
  type TaskMenuApiInterface,
  type TaskMenuEffects,
  type TaskMenuMachineTypes,
  taskMenuNoticeMilliseconds,
} from './task-menu.domain';
import {
  hasUndo,
  isOpenable,
  readRequest,
  readUndoRequest,
  toChangedContents,
  toOpenedContents,
  toRefusedContents,
  toRequestContents,
} from './task-menu.helpers';

export function createTaskMenuMachine(taskApi: TaskMenuApiInterface, effects: TaskMenuEffects) {
  return setup({
    types: {} as TaskMenuMachineTypes,
    actors: {
      sendChange: createTaskMenuRequest(taskApi, sendMenuChange),
      sendUndo: createTaskMenuRequest(taskApi, sendMenuUndo),
    },
    delays: { noticeDelay: taskMenuNoticeMilliseconds },
    guards: { hasUndo, isOpenable },
    actions: {
      recordTask: assign(toOpenedContents),
      recordRequest: assign(input => toRequestContents(effects, input)),
      recordChanged: assign(toChangedContents),
      recordRefused: assign(toRefusedContents),
      recordFailed: assign({ notice: { type: 'failed' } }),
      clearNotice: assign({ notice: null }),
      refreshTasks: () => effects.refreshTasks(),
    },
  }).createMachine({
    context: { task: null, request: null, notice: null },
    type: 'parallel',
    states: {
      menu: {
        initial: 'closed',
        states: {
          closed: {
            on: { opened: { guard: 'isOpenable', target: 'open', actions: 'recordTask' } },
          },
          open: { on: { closed: 'closed', changeChosen: 'closed' } },
        },
      },
      change: {
        initial: 'idle',
        on: { changeChosen: { target: '.sending', actions: 'recordRequest' } },
        states: {
          idle: { entry: 'clearNotice' },
          sending: {
            invoke: { src: 'sendChange', input: readRequest },
            on: {
              changed: { target: 'noticed', actions: ['recordChanged', 'refreshTasks'] },
              refused: { target: 'noticed', actions: ['recordRefused', 'refreshTasks'] },
              failed: { target: 'noticed', actions: 'recordFailed' },
            },
          },
          noticed: {
            after: { noticeDelay: 'idle' },
            on: { noticeClosed: 'idle', undoPressed: { guard: 'hasUndo', target: 'undoing' } },
          },
          undoing: {
            invoke: { src: 'sendUndo', input: readUndoRequest },
            on: {
              undone: { target: 'idle', actions: 'refreshTasks' },
              refused: { target: 'noticed', actions: ['recordRefused', 'refreshTasks'] },
              failed: { target: 'noticed', actions: 'recordFailed' },
            },
          },
        },
      },
    },
  });
}
