import { emptyTaskViewFilter } from '../task-view/task-view.domain';
import { isSameQuery, toDraftQuery } from './picked-tasks.helpers';
import type {
  TaskViewPickerContext,
  TaskViewPickerPhase,
  TaskViewPickerSnapshot,
  TaskViewSaveStatus,
} from './task-view-picker.domain';

const saveStatuses = [
  ['waiting', 'saving'],
  ['autosaving', 'saving'],
  ['resuming', 'saving'],
  ['invalid', 'invalid'],
  ['retrying', 'retrying'],
] as const;

export function toTaskViewPickerPhase(snapshot: TaskViewPickerSnapshot): TaskViewPickerPhase {
  if (snapshot.matches('loading')) {
    return 'loading';
  }

  return snapshot.matches('loadFailed') ? 'loadFailed' : 'ready';
}

export function toTaskViewSaveStatus(snapshot: TaskViewPickerSnapshot): TaskViewSaveStatus {
  const match = saveStatuses.find(([state]) => snapshot.matches({ ready: state }));
  return match?.[1] ?? 'saved';
}

export function isCreatingTaskView(snapshot: TaskViewPickerSnapshot): boolean {
  return snapshot.matches({ ready: 'creating' });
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

function isChosenViewSaved({ taskViews, chosenViewId }: TaskViewPickerContext): boolean {
  return taskViews.some(view => view.id === chosenViewId);
}
