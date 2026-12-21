import { and, not, or, stateIn } from 'xstate';

import type { RoutineIdRequest } from '../routine/routine.domain';
import { toNewTaskRequest } from './routine-editor-changes.helpers';
import { readRoutineIdRequest, toSaveRequest } from './routine-editor-autosave.helpers';
import {
  toArchiveDialogStates,
  toAutosaveGuards,
  toAutosaveRegion,
  toLoadingStates,
} from '../editor/editor-regions.helpers';
import { createdTaskRegion, historyRegion } from './routine-editor-history-regions.helpers';
import { setupRoutineEditor } from './routine-editor-setup.helpers';
import type { RoutineEditorApis, RoutineEditorEffects } from './routine-editor.domain';

const autosaveRegion = toAutosaveRegion('#routineEditor.done', 'saveRoutine', toSaveRequest);

const archiveDialogStates = toArchiveDialogStates('routineEditor');

const { isSaved } = toAutosaveGuards('routineEditor');

const isUnsavable = or([
  stateIn('#routineEditor.open.autosave.invalid'),
  stateIn('#routineEditor.open.autosave.refused'),
]);

const archiveAnswers = {
  archiveSaved: { target: 'closed', actions: 'recordArchiveSaved' },
  archiveRefused: { target: 'closed', actions: 'recordRefusal' },
  archiveUnconfirmed: { target: 'closed', actions: 'recordArchiveUnconfirmed' },
} as const;

const dialogRegion = {
  initial: 'closed',
  states: {
    ...archiveDialogStates,
    closed: {
      ...archiveDialogStates.closed,
      on: {
        ...archiveDialogStates.closed.on,
        restoreRequested: { target: 'restoring', actions: 'clearErrors' },
      },
    },
    confirmingArchive: {
      on: {
        archiveCanceled: 'closed',
        archiveConfirmed: { target: 'archiving', actions: 'clearErrors' },
      },
    },
    archiving: {
      initial: 'awaitingSave',
      states: {
        awaitingSave: { always: { guard: or([isSaved, isUnsavable]), target: 'sending' } },
        sending: { invoke: { src: 'archiveRoutine', input: readRoutineIdRequest } },
      },
      on: archiveAnswers,
    },
    restoring: {
      invoke: { src: 'restoreRoutine', input: readRoutineIdRequest },
      on: archiveAnswers,
    },
  },
} as const;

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
      draft: { name: '', entries: [] },
      tasks: [],
      routines: [],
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
      hasPendingChange: false,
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
          draftRestored: { guard: not('isArchived'), actions: ['clearHistory', 'raiseRestored'] },
        },
        states: {
          entries: {
            initial: 'editing',
            states: {
              editing: {
                on: {
                  entryMoved: { guard: not('isArchived'), actions: 'raiseMove' },
                  selectStarted: {
                    guard: not('isArchived'),
                    target: 'selecting',
                    actions: 'clearSelection',
                  },
                },
              },
              selecting: {
                on: {
                  entryToggled: { actions: 'toggleSelection' },
                  allSelected: { actions: 'selectAll' },
                  noneSelected: { actions: 'clearSelection' },
                  selectedRemoved: { actions: ['raiseRemoval', 'clearSelection'] },
                  selectEnded: { target: 'editing', actions: 'clearSelection' },
                },
              },
            },
          },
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
                on: { ...autosaveRegion.states.waiting.on, archiveConfirmed: 'saving' },
              },
              refused: { entry: 'refreshOnStaleEntries' },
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
                    actions: ['resaveAfterMissingTask', 'recordRefreshedTasks'],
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
