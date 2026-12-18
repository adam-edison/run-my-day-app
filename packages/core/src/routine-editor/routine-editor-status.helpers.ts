import { findSaveStatus } from '../editor/save-status.helpers';
import type { SaveStatus } from '../task-editor/task-editor.domain';
import type { RoutineEditorSnapshot } from './routine-editor-actor.domain';
import type { RoutineEditorPhase, RoutineEditorState } from './routine-editor.domain';

const dialogPhases = ['confirmingLeave', 'confirmingArchive', 'archiving', 'restoring'] as const;

export function toRoutineEditorState(snapshot: RoutineEditorSnapshot): RoutineEditorState {
  const { draft, tasks, routines, dayAndTimeHistory } = snapshot.context;
  const { nameError, entriesError, isArchived, rejection, unconfirmedChange } = snapshot.context;
  const { taskTitleError, taskAddProblem, selectedKeys } = snapshot.context;
  const phase = toPhase(snapshot);
  const saveStatus = toSaveStatus(snapshot);
  const isSelecting = snapshot.matches({ open: { entries: 'selecting' } });
  const isAddingTask = snapshot.matches({ open: { adding: 'creating' } });
  return {
    ...draft,
    phase,
    saveStatus,
    entryMode: isSelecting ? 'selecting' : 'editing',
    isAddingTask,
    isLeaveBlocked: phase !== 'done' && (saveStatus !== 'saved' || isAddingTask),
    tasks,
    routines,
    dayAndTimeHistory,
    nameError,
    entriesError,
    isArchived,
    rejection,
    unconfirmedChange,
    taskTitleError,
    taskAddProblem,
    selectedKeys,
  };
}

function toPhase(snapshot: RoutineEditorSnapshot): RoutineEditorPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value;
  }

  const dialogPhase = dialogPhases.find(phase => snapshot.matches({ open: { dialog: phase } }));
  return dialogPhase ?? 'ready';
}

function toSaveStatus(snapshot: RoutineEditorSnapshot): SaveStatus {
  return findSaveStatus(state => snapshot.matches({ open: { autosave: state } }));
}
