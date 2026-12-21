import { readTaskIdRequest, toSaveRequest } from './task-editor-autosave.helpers';
import {
  toArchiveDialogStates,
  toAutosaveRegion,
  toLoadingStates,
} from '../editor/editor-regions.helpers';
import { setupTaskEditor } from './task-editor-setup.helpers';
import { historyRegion } from './task-editor-history.helpers';
import { progressRegion } from './task-editor-step-done.helpers';
import { createTaskEditorContext } from './task-editor-context.helpers';
import { completionRegion } from './task-editor-completion.helpers';
import type { TaskEditorApis, TaskEditorEffects, TaskEditorInput } from './task-editor.domain';

const change = { actions: 'raiseChange' } as const;

const savingRegion = toAutosaveRegion('#taskEditor.done', 'saveTask', toSaveRequest);

const autosaveRegion = {
  ...savingRegion,
  states: {
    ...savingRegion.states,
    saved: {
      ...savingRegion.states.saved,
      on: {
        ...savingRegion.states.saved.on,
        progressRefreshed: { actions: 'recordRefreshedProgress' },
      },
    },
  },
} as const;

const dialogRegion = {
  initial: 'closed',
  states: {
    ...toArchiveDialogStates('taskEditor'),
    confirmingArchive: {
      on: {
        archiveCanceled: 'closed',
        archiveConfirmed: { target: 'closed', actions: 'raiseArchive' },
      },
    },
  },
} as const;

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
          notesChanged: change,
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
                  insertStarted: 'inserting',
                },
              },
              inserting: {
                on: {
                  stepInserted: { target: 'editing', actions: 'raiseChange' },
                  insertEnded: 'editing',
                },
              },
              dragging: { on: { dragEnded: 'editing' } },
              selecting: {
                on: {
                  stepToggled: { actions: 'toggleSelection' },
                  allSelected: { actions: 'selectAll' },
                  noneSelected: { actions: 'clearSelection' },
                  copied: { actions: 'copySteps' },
                  draftReplaced: { actions: 'raiseChange' },
                  stepsDeleted: { actions: ['clearSelection', 'raiseChange'] },
                  stepDeleteRefused: { actions: 'recordLastStepKept' },
                  selectEnded: { target: 'editing', actions: 'clearSelection' },
                },
              },
            },
          },
          autosave: autosaveRegion,
          progress: progressRegion,
          completion: completionRegion,
          history: historyRegion,
          dialog: dialogRegion,
        },
      },
      done: { type: 'final' },
    },
  });
}
