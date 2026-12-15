import { and } from 'xstate';

import type { RoutineIdRequest } from '../routine/routine.domain';
import { readNewTaskTitle } from './routine-editor-changes.helpers';
import {
  isSaved,
  isUnsaved,
  readRoutineIdRequest,
  toSaveRequest,
} from './routine-editor-autosave.helpers';
import { toAutosaveRegion, toLoadingStates } from '../task-editor/editor-regions.helpers';
import { setupRoutineEditor } from './routine-editor-setup.helpers';
import type { RoutineEditorApis, RoutineEditorEffects } from './routine-editor.domain';

const addedTask = ['clearTaskTitle', 'clearTaskAddProblem', 'raiseAddedTask'] as const;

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
      nameError: null,
      entriesError: null,
      rejection: null,
      taskTitleError: null,
      taskAddProblem: null,
      selectedKeys: [],
      retryCount: 0,
      hasPendingChange: false,
      isLeaving: false,
    },
    initial: 'loading',
    states: {
      ...toLoadingStates('loadRoutine', readRoutineIdRequest),
      open: {
        type: 'parallel',
        on: { nameChanged: { actions: 'raiseNameChange' } },
        states: {
          entries: {
            initial: 'editing',
            states: {
              editing: {
                on: {
                  entriesChanged: { actions: 'raiseEntriesChange' },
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
                  taskChosen: { actions: addedTask },
                  newTaskRequested: [
                    { guard: 'isNewTaskTitleInvalid', actions: 'recordInvalidTaskTitle' },
                    { target: 'creating', actions: 'clearTaskAddProblem' },
                  ],
                },
              },
              creating: {
                invoke: { src: 'createTask', input: readNewTaskTitle },
                on: {
                  taskCreated: { target: 'idle', actions: ['recordCreatedTask', ...addedTask] },
                  taskCreateRefused: { target: 'idle', actions: 'recordTaskAddProblem' },
                  taskCreateUnconfirmed: { target: 'idle', actions: 'recordTaskAddProblem' },
                },
              },
            },
          },
          autosave: toAutosaveRegion('#routineEditor.done', 'saveRoutine', toSaveRequest),
          dialog: {
            initial: 'closed',
            states: {
              closed: {
                always: {
                  guard: and(['isLeaving', isUnsaved]),
                  target: 'confirmingLeave',
                  actions: 'clearLeaving',
                },
                on: { leaveRequested: { guard: isUnsaved, target: 'confirmingLeave' } },
              },
              confirmingLeave: {
                always: { guard: isSaved, target: '#routineEditor.done' },
                on: { leaveCanceled: 'closed', changesDiscarded: '#routineEditor.done' },
              },
            },
          },
        },
      },
      done: { type: 'final' },
    },
  });
}
