import { emptyTaskViewFilter } from '../task-view/task-view.domain';
import { isChosenViewSaved, isSameQuery, toDraftQuery } from './picked-tasks.helpers';
import type {
  TaskViewPickerContext,
  TaskViewPickerPhase,
  TaskViewPickerSnapshot,
  TaskViewSaveStatus,
} from './task-view-picker.domain';

const saveStatusByState: Record<string, TaskViewSaveStatus> = {
  waiting: 'saving',
  autosaving: 'saving',
  checking: 'saving',
  invalid: 'invalid',
  retrying: 'retrying',
  refused: 'refused',
};

const pendingStates = new Set(['waiting', 'autosaving', 'checking', 'retrying']);

export function toTaskViewPickerPhase(snapshot: TaskViewPickerSnapshot): TaskViewPickerPhase {
  if (snapshot.matches('loading')) {
    return 'loading';
  }

  return snapshot.matches('loadFailed') ? 'loadFailed' : 'ready';
}

export function toTaskViewSaveStatus(snapshot: TaskViewPickerSnapshot): TaskViewSaveStatus {
  return saveStatusByState[toAutosaveState(snapshot)] ?? 'saved';
}

export function isTaskViewSavePending(snapshot: TaskViewPickerSnapshot): boolean {
  const state = toAutosaveState(snapshot);
  return pendingStates.has(state);
}

export function isCreatingTaskView(snapshot: TaskViewPickerSnapshot): boolean {
  return snapshot.matches({ ready: { create: 'creating' } });
}

export function isNewViewEdited(context: TaskViewPickerContext): boolean {
  const empty = { filter: emptyTaskViewFilter, sorts: [] };
  const query = toDraftQuery(context);
  return !isChosenViewSaved(context) && !isSameQuery(query, empty);
}

export function isViewChangedSinceOpened(context: TaskViewPickerContext): boolean {
  const { openedQuery } = context;
  const query = toDraftQuery(context);
  return isChosenViewSaved(context) && openedQuery !== null && !isSameQuery(query, openedQuery);
}

function toAutosaveState({ value }: TaskViewPickerSnapshot): string {
  return typeof value === 'object' ? value.ready.autosave : '';
}
