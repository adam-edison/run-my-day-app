import { assign, setup } from 'xstate';

import {
  hasRedo,
  hasUndo,
  readUndoEntry,
  toChangedHistory,
  toRedoDroppedHistory,
  toRedoneHistory,
  toRedoRequestContents,
  toUndoDroppedHistory,
  toUndoneHistory,
} from './task-menu-history.helpers';
import {
  createTaskMenuRequest,
  sendMenuChange,
  sendMenuRedo,
  sendMenuUndo,
} from './task-menu-requests.helpers';
import {
  type TaskMenuApiInterface,
  type TaskMenuEffects,
  type TaskMenuMachineTypes,
  taskMenuNoticeMilliseconds,
} from './task-menu.domain';
import {
  isOpenable,
  readRequest,
  toChangedNotice,
  toOpenedContents,
  toRefusedContents,
  toRequestContents,
  toSplitRequestContents,
} from './task-menu.helpers';

const historyPresses = {
  undoPressed: { guard: 'hasUndo', target: 'undoing' },
  redoPressed: { guard: 'hasRedo', target: 'redoing', actions: 'recordRedoRequest' },
} as const;

export function createTaskMenuMachine(taskApi: TaskMenuApiInterface, effects: TaskMenuEffects) {
  const tools = { taskApi, createId: () => effects.createId() };

  return setup({
    types: {} as TaskMenuMachineTypes,
    actors: {
      sendChange: createTaskMenuRequest(tools, sendMenuChange),
      sendUndo: createTaskMenuRequest(tools, sendMenuUndo),
      sendRedo: createTaskMenuRequest(tools, sendMenuRedo),
    },
    delays: { noticeDelay: taskMenuNoticeMilliseconds },
    guards: { hasUndo, hasRedo, isOpenable },
    actions: {
      recordTask: assign(toOpenedContents),
      recordRequest: assign(input => toRequestContents(effects, input)),
      recordSplitRequest: assign(input => toSplitRequestContents(effects, input)),
      recordRedoRequest: assign(input => toRedoRequestContents(effects, input)),
      recordNotice: assign(toChangedNotice),
      recordChanged: assign(toChangedHistory),
      recordUndone: assign(toUndoneHistory),
      recordRedone: assign(toRedoneHistory),
      dropUndo: assign(toUndoDroppedHistory),
      dropRedo: assign(toRedoDroppedHistory),
      recordRefused: assign(toRefusedContents),
      recordFailed: assign({ notice: { type: 'failed' } }),
      clearNotice: assign({ notice: null }),
      forgetChanges: assign({ undoEntries: [], redoEntries: [] }),
      refreshTasks: () => effects.refreshTasks(),
    },
  }).createMachine({
    context: { task: null, request: null, undoEntries: [], redoEntries: [], notice: null },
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
        on: {
          changeChosen: { target: '.sending', actions: 'recordRequest' },
          splitChosen: { target: '.sending', actions: 'recordSplitRequest' },
          pageLeft: { target: '.idle', actions: 'forgetChanges' },
        },
        states: {
          idle: { entry: 'clearNotice', on: historyPresses },
          sending: {
            invoke: { src: 'sendChange', input: readRequest },
            on: {
              changed: {
                target: 'noticed',
                actions: ['recordChanged', 'recordNotice', 'refreshTasks'],
              },
              refused: { target: 'noticed', actions: ['recordRefused', 'refreshTasks'] },
              failed: { target: 'noticed', actions: 'recordFailed' },
            },
          },
          noticed: {
            after: { noticeDelay: 'idle' },
            on: { noticeClosed: 'idle', ...historyPresses },
          },
          undoing: {
            entry: 'clearNotice',
            invoke: { src: 'sendUndo', input: readUndoEntry },
            on: {
              undone: { target: 'idle', actions: ['recordUndone', 'refreshTasks'] },
              refused: {
                target: 'noticed',
                actions: ['dropUndo', 'recordRefused', 'refreshTasks'],
              },
              failed: { target: 'noticed', actions: 'recordFailed' },
            },
          },
          redoing: {
            entry: 'clearNotice',
            invoke: { src: 'sendRedo', input: readRequest },
            on: {
              changed: { target: 'idle', actions: ['recordRedone', 'refreshTasks'] },
              refused: {
                target: 'noticed',
                actions: ['dropRedo', 'recordRefused', 'refreshTasks'],
              },
              failed: { target: 'noticed', actions: 'recordFailed' },
            },
          },
        },
      },
    },
  });
}
