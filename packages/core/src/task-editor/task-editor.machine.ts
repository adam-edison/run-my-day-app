import { readTaskIdRequest } from './task-editor-autosave.helpers';
import { toSaveRequest } from './task-editor-merge.helpers';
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

const autosaveRegion = toAutosaveRegion('#taskEditor.done', 'saveTask', toSaveRequest);

const heldRefresh = {
  guard: 'hasHeldRefresh',
  target: 'editing',
  actions: ['clearSelection', 'raiseHeldRefresh'],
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
          labelsChanged: change,
          notesChanged: change,
          announcesResumingChanged: change,
          extraCompletionsChanged: change,
          dueChanged: change,
          draftRestored: { actions: 'raiseRestored' },
          undoDropped: { actions: ['recordUndoDropped', 'dropRefusedUndo'] },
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
              inserting: { on: { insertEnded: 'editing' } },
              dragging: { on: { dragEnded: [heldRefresh, { target: 'editing' }] } },
              selecting: {
                on: {
                  stepToggled: { actions: 'toggleSelection' },
                  allSelected: { actions: 'selectAll' },
                  noneSelected: { actions: 'clearSelection' },
                  copied: { actions: 'copySteps' },
                  draftReplaced: { actions: 'raiseChange' },
                  stepsDeleted: { actions: ['clearSelection', 'raiseChange'] },
                  stepDeleteRefused: { actions: 'recordLastStepKept' },
                  selectEnded: [heldRefresh, { target: 'editing', actions: 'clearSelection' }],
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
