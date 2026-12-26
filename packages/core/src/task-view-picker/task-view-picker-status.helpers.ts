import { toResetOrder } from '../task-view/manual-order.helpers';
import {
  isChosenViewSaved,
  isSameQuery,
  toBaseQuery,
  toDraftQuery,
  toManualOrder,
  toOpenedOrder,
} from './picked-tasks.helpers';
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
  refused: 'refused',
};

const pendingStates = new Set(['waiting', 'autosaving', 'checking']);

export function toTaskViewPickerPhase(snapshot: TaskViewPickerSnapshot): TaskViewPickerPhase {
  if (snapshot.matches('loading')) {
    return 'loading';
  }

  return snapshot.matches('loadFailed') ? 'loadFailed' : 'ready';
}

export function toTaskViewSaveStatus(snapshot: TaskViewPickerSnapshot): TaskViewSaveStatus {
  const { unsavedOrders } = snapshot.context;
  const isOrderUnsaved = unsavedOrders.some(change => change.type === 'saveManualOrder');
  return saveStatusByState[toAutosaveState(snapshot)] ?? (isOrderUnsaved ? 'saving' : 'saved');
}

export function isTaskViewSavePending(snapshot: TaskViewPickerSnapshot): boolean {
  const state = toAutosaveState(snapshot);
  return pendingStates.has(state);
}

export function isCreatingTaskView(snapshot: TaskViewPickerSnapshot): boolean {
  return snapshot.matches({ ready: { create: 'creating' } });
}

export function isNewViewEdited(context: TaskViewPickerContext): boolean {
  const query = toDraftQuery(context);
  const baseQuery = toBaseQuery(context);
  return !isChosenViewSaved(context) && !isSameQuery(query, baseQuery);
}

export function isViewChangedSinceOpened(context: TaskViewPickerContext): boolean {
  const { openedQuery } = context;
  const query = toDraftQuery(context);
  const isQueryChanged = openedQuery !== null && !isSameQuery(query, openedQuery);
  return isChosenViewSaved(context) && (isQueryChanged || isOrderChangedSinceOpened(context));
}

function isOrderChangedSinceOpened(context: TaskViewPickerContext): boolean {
  const opened = toOpenedOrder(context);
  const manualOrder = toManualOrder(context);
  const resetOrder = toResetOrder(opened, manualOrder);
  return opened.manualOrder.length > 0 && resetOrder.join() !== manualOrder.join();
}

function toAutosaveState({ value }: TaskViewPickerSnapshot): string {
  return typeof value === 'object' ? value.ready.autosave : '';
}
