import { and, not } from 'xstate';

import type { RoutineIdRequest } from '../routine/routine.domain';
import { toNewTaskRequest } from './routine-editor-changes.helpers';
import { readRoutineIdRequest, toSaveRequest } from './routine-editor-autosave.helpers';
import {
  toAutosaveRegion,
  toDeleteDialogRegion,
  toLoadingStates,
  withDeleteStops,
} from '../editor/editor-regions.helpers';
import { setupRoutineEditor } from './routine-editor-setup.helpers';
import type { RoutineEditorApis, RoutineEditorEffects } from './routine-editor.domain';

const savingRegion = toAutosaveRegion('#routineEditor.done', 'saveRoutine', toSaveRequest);

const autosaveRegion = withDeleteStops(savingRegion);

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
      isDeleteUnconfirmed: false,
      taskTitleError: null,
      taskAddProblem: null,
      unconfirmedTaskRequest: null,
      selectedKeys: [],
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
          nameChanged: { actions: 'raiseNameChange' },
          draftRestored: { actions: 'raiseRestored' },
        },
        states: {
          entries: {
            initial: 'editing',
            states: {
              editing: {
                on: {
                  entryMoved: { actions: 'raiseMove' },
                  selectStarted: { target: 'selecting', actions: 'clearSelection' },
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
                  taskChosen: { actions: ['settleUnconfirmedTask', ...addedEntry] },
                  routineChosen: { actions: addedEntry },
                  newTaskRequested: [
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
              refused: { entry: 'refreshOnStaleEntries' },
              saved: {
                always: {
                  guard: and(['isLeaving', not('isTaskPending')]),
                  target: '#routineEditor.done',
                },
                on: {
                  leaveRequested: [
                    { guard: 'isTaskPending', actions: 'markLeaving' },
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
          dialog: toDeleteDialogRegion('routineEditor', 'deleteRoutine', readRoutineIdRequest),
        },
      },
      done: { type: 'final' },
    },
  });
}
