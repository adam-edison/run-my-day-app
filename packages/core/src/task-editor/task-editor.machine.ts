import {
  leaveDialogStates,
  readTaskIdRequest,
  toSaveRequest,
} from './task-editor-autosave.helpers';
import { toAutosaveRegion, toLoadingStates } from '../editor/editor-regions.helpers';
import { setupTaskEditor } from './task-editor-setup.helpers';
import { historyRegion } from './task-editor-history.helpers';
import { progressRegion } from './task-editor-step-done.helpers';
import { createTaskEditorContext } from './task-editor-context.helpers';
import { completionRegion } from './task-editor-completion.helpers';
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
        on: {
          titleChanged: change,
          statusChanged: change,
          priorityChanged: change,
          dueChanged: change,
        },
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
          completion: completionRegion,
          history: historyRegion,
          dialog: {
            initial: 'closed',
            states: {
              ...leaveDialogStates,
              closed: {
                ...leaveDialogStates.closed,
                on: { ...leaveDialogStates.closed.on, deleteRequested: 'confirmingDelete' },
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
