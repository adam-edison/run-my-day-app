import { and } from 'xstate';

import {
  isSaved,
  isUnsaved,
  readTaskIdRequest,
  toSaveRequest,
} from './task-editor-autosave.helpers';
import { toAutosaveRegion, toLoadingStates } from './editor-regions.helpers';
import { setupTaskEditor } from './task-editor-setup.helpers';
import { progressRegion } from './task-editor-step-done.helpers';
import { createTaskEditorContext } from './task-editor-context.helpers';
import type { TaskEditorApis, TaskEditorEffects, TaskEditorInput } from './task-editor.domain';

const change = { actions: 'raiseChange' } as const;

const autosaveRegion = toAutosaveRegion('#taskEditor.done', 'saveTask', toSaveRequest);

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
      ...toLoadingStates('loadTask', readTaskIdRequest),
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
            ...autosaveRegion,
            on: {
              ...autosaveRegion.on,
              deleteConfirmed: '.stopped',
              deleteRefused: '.beforeDelete',
              deleteUnconfirmed: '.beforeDelete',
            },
            states: {
              ...autosaveRegion.states,
              stopped: { on: { draftChanged: {}, leaveRequested: {} } },
              beforeDelete: { type: 'history' },
            },
          },
          progress: progressRegion,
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
