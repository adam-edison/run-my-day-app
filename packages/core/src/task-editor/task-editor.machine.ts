import { and } from 'xstate';

import {
  isSaved,
  isUnsaved,
  readTaskIdRequest,
  toSaveRequest,
} from './task-editor-autosave.helpers';
import { setupTaskEditor } from './task-editor-setup.helpers';
import { progressRegion } from './task-editor-step-done.helpers';
import { createTaskEditorContext } from './task-editor-context.helpers';
import { completionRegion } from './task-editor-completion.helpers';
import type { TaskEditorApis, TaskEditorEffects, TaskEditorInput } from './task-editor.domain';

const change = { actions: 'raiseChange' } as const;

export function createTaskEditorMachine(
  apis: TaskEditorApis,
  effects: TaskEditorEffects,
  input: TaskEditorInput
) {
  return setupTaskEditor(apis, effects).createMachine({
    id: 'taskEditor',
    context: createTaskEditorContext(input),
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadTask', input: readTaskIdRequest },
        on: {
          loaded: { target: 'open', actions: 'recordLoadedDraft' },
          loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: { target: 'loading', actions: 'clearErrors' } } },
      open: {
        type: 'parallel',
        on: { titleChanged: change, statusChanged: change, dueChanged: change },
        states: {
          steps: {
            initial: 'editing',
            states: {
              editing: {
                on: {
                  stepsChanged: { actions: 'raiseChange' },
                  dragStarted: 'dragging',
                  selectStarted: { target: 'selecting', actions: 'clearSelection' },
                },
              },
              dragging: { on: { dragEnded: 'editing' } },
              selecting: {
                on: {
                  stepToggled: { actions: 'toggleSelection' },
                  allSelected: { actions: 'selectAll' },
                  noneSelected: { actions: 'clearSelection' },
                  copied: { actions: 'copySteps' },
                  pasted: { actions: 'raiseChange' },
                  stepsDeleted: { actions: ['clearSelection', 'raiseChange'] },
                  stepDeleteRefused: { actions: 'recordLastStepKept' },
                  selectEnded: { target: 'editing', actions: 'clearSelection' },
                },
              },
            },
          },
          autosave: {
            initial: 'saved',
            on: {
              draftChanged: [
                { guard: 'isEventDraftInvalid', target: '.invalid', actions: 'recordDraft' },
                { guard: 'isTypedChange', target: '.waiting', actions: 'recordDraft' },
                { target: '.saving', actions: 'recordDraft' },
              ],
              deleteConfirmed: '.stopped',
              deleteRefused: '.beforeDelete',
              deleteUnconfirmed: '.beforeDelete',
            },
            states: {
              saved: {
                always: { guard: 'isLeaving', target: '#taskEditor.done' },
                on: { leaveRequested: '#taskEditor.done' },
              },
              waiting: {
                after: { typedChangeSaveDelay: 'saving' },
                on: {
                  draftChanged: {
                    guard: 'isValidTypedChange',
                    target: 'waiting',
                    reenter: true,
                    actions: 'recordDraft',
                  },
                  leaveRequested: { target: 'saving', actions: 'markLeaving' },
                },
              },
              saving: {
                entry: 'recordSaving',
                invoke: { src: 'saveTask', input: toSaveRequest },
                on: {
                  draftChanged: { actions: ['recordDraft', 'markPendingChange'] },
                  leaveRequested: { actions: 'markLeaving' },
                  saved: [
                    { guard: 'hasPendingChange', target: 'resuming', actions: 'recordSaved' },
                    { target: 'saved', actions: 'recordSaved' },
                  ],
                  saveRefused: { target: 'refused', actions: 'recordRefusal' },
                  saveUnconfirmed: 'retrying',
                },
              },
              resuming: {
                always: [{ guard: 'isDraftInvalid', target: 'invalid' }, { target: 'saving' }],
              },
              invalid: {},
              retrying: { after: { retryDelay: 'resuming' }, exit: 'countRetry' },
              refused: {},
              stopped: { on: { draftChanged: {}, leaveRequested: {} } },
              beforeDelete: { type: 'history' },
            },
          },
          progress: progressRegion,
          completion: completionRegion,
          history: {
            initial: 'settled',
            on: {
              undoRequested: {
                guard: 'canUndo',
                target: '.settled',
                actions: ['raiseUndo', 'recordUndo'],
              },
              redoRequested: {
                guard: 'canRedo',
                target: '.settled',
                actions: ['raiseRedo', 'recordRedo'],
              },
            },
            states: {
              settled: {
                on: {
                  draftChanged: [
                    { guard: 'isIgnoredChange' },
                    { guard: 'isTypedChange', target: 'typing', actions: 'recordHistory' },
                    { actions: 'recordHistory' },
                  ],
                },
              },
              typing: {
                after: { typedChangeSaveDelay: 'settled' },
                on: {
                  draftChanged: [
                    { guard: 'isIgnoredChange' },
                    { guard: 'isSameTypedField', target: 'typing', reenter: true },
                    {
                      guard: 'isTypedChange',
                      target: 'typing',
                      reenter: true,
                      actions: 'recordHistory',
                    },
                    { target: 'settled', actions: 'recordHistory' },
                  ],
                },
              },
            },
          },
          dialog: {
            initial: 'closed',
            states: {
              closed: {
                always: {
                  guard: and(['isLeaving', isUnsaved]),
                  target: 'confirmingLeave',
                  actions: 'clearLeaving',
                },
                on: {
                  deleteRequested: 'confirmingDelete',
                  leaveRequested: { guard: isUnsaved, target: 'confirmingLeave' },
                },
              },
              confirmingLeave: {
                always: { guard: isSaved, target: '#taskEditor.done' },
                on: { leaveCanceled: 'closed', changesDiscarded: '#taskEditor.done' },
              },
              confirmingDelete: {
                on: {
                  deleteCanceled: 'closed',
                  deleteConfirmed: { target: 'deleting', actions: 'clearErrors' },
                },
              },
              deleting: {
                invoke: { src: 'deleteTask', input: readTaskIdRequest },
                on: {
                  deleted: '#taskEditor.done',
                  deleteRefused: { target: 'closed', actions: 'recordRefusal' },
                  deleteUnconfirmed: { target: 'closed', actions: 'recordDeleteUnconfirmed' },
                },
              },
            },
          },
        },
      },
      done: { type: 'final' },
    },
  });
}
