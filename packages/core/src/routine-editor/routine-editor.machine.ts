import { and, not } from 'xstate';

import type { RoutineIdRequest } from '../routine/routine.domain';
import { toNewTaskRequest } from './routine-editor-changes.helpers';
import { readRoutineIdRequest } from './routine-editor-autosave.helpers';
import { toSaveRequest } from './routine-editor-merge.helpers';
import {
  toAutosaveRegion,
  toEntriesRegion,
  toLoadingStates,
} from '../editor/editor-regions.helpers';
import { historyRegion } from '../editor/history-region.helpers';
import { dialogRegion } from './routine-editor-dialog-region.helpers';
import { createdTaskRegion } from './routine-editor-history-regions.helpers';
import { setupRoutineEditor } from './routine-editor-setup.helpers';
import type {
  RoutineDraft,
  RoutineEditorApis,
  RoutineEditorEffects,
} from './routine-editor.domain';

const autosaveRegion = toAutosaveRegion('#routineEditor.done', 'saveRoutine', toSaveRequest);

const emptyDraft: RoutineDraft = { name: '', entries: [] };

const addedEntry = ['clearTaskTitle', 'clearTaskAddProblem', 'raiseAddedEntry'] as const;

export function createRoutineEditorMachine(
  apis: RoutineEditorApis,
  effects: RoutineEditorEffects,
  { id }: RoutineIdRequest
) {
  return setupRoutineEditor(apis, effects).createMachine({
    id: 'routineEditor',
    context: {
      routineId: id,
      draft: emptyDraft,
      savedDraft: emptyDraft,
      sentDraft: null,
      heldRoutine: null,
      tasks: [],
      routines: [],
      views: [],
      dayAndTimeHistory: [],
      nameError: null,
      entriesError: null,
      rejection: null,
      isArchived: false,
      unconfirmedChange: null,
      taskTitleError: null,
      taskAddProblem: null,
      unconfirmedTaskRequest: null,
      selectedKeys: [],
      undoEntries: [],
      redoEntries: [],
      createdTaskProblem: null,
      retryCount: 0,
      isLeaving: false,
      isTaskPending: false,
    },
    initial: 'loading',
    states: {
      ...toLoadingStates('loadRoutine', readRoutineIdRequest),
      open: {
        type: 'parallel',
        on: {
          nameChanged: { guard: not('isArchived'), actions: 'raiseNameChange' },
          announcementsChanged: {
            guard: not('isArchived'),
            actions: 'raiseAnnouncementsChange',
          },
          draftRestored: { guard: not('isArchived'), actions: ['clearHistory', 'raiseRestored'] },
        },
        states: {
          entries: toEntriesRegion(),
          adding: {
            initial: 'idle',
            states: {
              idle: {
                on: {
                  taskTitleChanged: { actions: 'clearTaskAddProblem' },
                  taskChosen: {
                    guard: not('isArchived'),
                    actions: ['settleUnconfirmedTask', ...addedEntry],
                  },
                  routineChosen: { guard: not('isArchived'), actions: addedEntry },
                  viewChosen: { guard: not('isArchived'), actions: addedEntry },
                  newTaskRequested: [
                    { guard: 'isArchived' },
                    { guard: 'isNewTaskTitleInvalid', actions: 'recordInvalidTaskTitle' },
                    { target: 'creating', actions: ['clearTaskAddProblem', 'markTaskPending'] },
                  ],
                },
              },
              creating: {
                invoke: { src: 'createTask', input: input => toNewTaskRequest(effects, input) },
                on: {
                  taskCreated: { target: 'idle', actions: ['recordCreatedTask', ...addedEntry] },
                  taskCreateRefused: { target: 'idle', actions: 'recordTaskAddProblem' },
                  taskCreateUnconfirmed: { target: 'idle', actions: 'recordUnconfirmedTask' },
                },
              },
            },
          },
          autosave: {
            ...autosaveRegion,
            states: {
              ...autosaveRegion.states,
              waiting: {
                ...autosaveRegion.states.waiting,
                on: { ...autosaveRegion.states.waiting.on, archiveConfirmed: 'resuming' },
              },
              refused: {
                entry: 'refreshOnStaleEntries',
                on: { itemRefreshed: { guard: 'isRefusedEntryLost' } },
              },
              saved: {
                always: {
                  guard: and(['isLeaving', not('isTaskWaiting')]),
                  target: '#routineEditor.done',
                },
                on: {
                  leaveRequested: [
                    { guard: 'isTaskWaiting', actions: 'markLeaving' },
                    { target: '#routineEditor.done' },
                  ],
                },
              },
            },
          },
          refreshing: {
            initial: 'idle',
            states: {
              idle: { on: { refreshed: 'loading' } },
              loading: {
                invoke: { src: 'refreshTasks', input: null },
                on: {
                  refreshed: { target: 'loading', reenter: true },
                  tasksRefreshed: {
                    target: 'idle',
                    actions: [
                      'resaveAfterMissingTask',
                      'recordRefreshedTasks',
                      'raiseRefreshedRoutine',
                    ],
                  },
                  refreshFailed: 'idle',
                },
              },
            },
          },
          dialog: dialogRegion,
          history: historyRegion,
          createdTask: createdTaskRegion,
        },
      },
      done: { type: 'final' },
    },
  });
}
