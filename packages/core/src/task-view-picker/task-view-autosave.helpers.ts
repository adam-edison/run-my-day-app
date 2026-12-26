import { assertEvent, fromCallback } from 'xstate';

import type { UpdateTaskViewRequest } from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import {
  isChosenViewSaved,
  isKnownView,
  isSameQuery,
  toDraftQuery,
  toKnownViews,
  toSavedOrder,
} from './picked-tasks.helpers';
import type {
  KeptTaskViewEdit,
  TaskViewApiInterface,
  TaskViewPickerContext,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
} from './task-view-picker.domain';

const chooseAndCheck = { target: 'checking', actions: 'recordChosenView' } as const;

const holdWhileDeleting = { guard: 'isUnsavedViewDeleting', target: 'held' } as const;

const refreshWhenNotCreating = {
  guard: 'isNotBusy',
  target: '#taskViewPicker.reloading',
} as const;

const draftChecks = [
  { guard: 'isOnAllTasks', target: '#taskViewPicker.ready.autosave.saved' },
  { guard: 'isDraftSaved', target: '#taskViewPicker.ready.autosave.saved', actions: 'clearDraft' },
  { guard: 'isDraftUnfinished', target: '#taskViewPicker.ready.autosave.invalid' },
] as const;

const waitAgain = { target: 'waiting', reenter: true, actions: 'recordUnsavedView' } as const;

export const taskViewAutosaveRegion = {
  initial: 'checking',
  on: {
    draftChanged: [...draftChecks, { target: '.waiting', actions: 'recordUnsavedView' }],
    saveRefused: { guard: 'isOnSavedView', target: '.refused' },
  },
  states: {
    checking: {
      always: [
        { guard: 'isOnAllTasks', target: 'saved' },
        { guard: 'isDraftSent', target: 'saved', actions: 'clearDraft' },
        { guard: 'isDraftSaved', target: 'saved', actions: 'clearDraft' },
        { guard: 'isDraftUnfinished', target: 'invalid' },
        { target: 'autosaving', actions: 'recordUnsavedView' },
      ],
    },
    saved: { on: { refreshed: refreshWhenNotCreating } },
    waiting: {
      after: { taskViewSaveDelay: 'autosaving' },
      on: {
        draftChanged: [...draftChecks, waitAgain],
        viewChosen: { target: 'autosaving', actions: 'recordChosenView' },
        pageHidden: 'autosaving',
        saveRefused: {},
        deleteConfirmed: holdWhileDeleting,
      },
    },
    autosaving: {
      invoke: { src: 'autosaveTaskView', input: toUnsavedViewInput },
      on: {
        draftChanged: {},
        saveRefused: {},
        viewAutosaved: { target: 'checking', actions: 'recordAutosavedView' },
        autosaveFailed: 'waiting',
        autosaveMissing: { target: 'checking', actions: 'recordAutosaveMissing' },
        deleteConfirmed: holdWhileDeleting,
      },
    },
    invalid: {
      on: { viewChosen: chooseAndCheck, refreshed: refreshWhenNotCreating, saveRefused: {} },
    },
    held: { on: { deleteFailed: 'waiting' } },
    refused: { on: { viewChosen: chooseAndCheck, refreshed: refreshWhenNotCreating } },
  },
} as const;

export function isDraftSaved({ context }: TaskViewPickerPieceInput): boolean {
  const saved = toDraftQuery({ ...context, draft: null });
  return context.draft === null || isSameQuery(context.draft, saved);
}

export function isDraftSent({ context }: TaskViewPickerPieceInput): boolean {
  const { draft, unsavedView } = context;
  const sent =
    unsavedView === null ? null : { filter: unsavedView.filter, sorts: unsavedView.sorts };
  const isSameView = unsavedView?.id === context.chosenViewId;
  return draft !== null && sent !== null && isSameView && isSameQuery(draft, sent);
}

export function isDraftUnfinished({ context }: TaskViewPickerPieceInput): boolean {
  const query = toDraftQuery(context);
  return hasUnfinishedCondition(query.filter);
}

export function toUnsavedView({ context }: TaskViewPickerPieceInput) {
  const chosenView = context.taskViews.find(view => view.id === context.chosenViewId);
  const query = toDraftQuery(context);
  const unsavedView = chosenView === undefined ? null : { ...query, id: chosenView.id };
  return { unsavedView };
}

export function toAutosavedViews({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'viewAutosaved');
  const { id, filter, sorts } = event.view;
  const taskViews = context.taskViews.map(view =>
    view.id === id ? { ...view, filter, sorts } : view
  );
  return { taskViews };
}

export function toKeptTaskViewEdit(context: TaskViewPickerContext): KeptTaskViewEdit[] {
  const { draft, saveName, renamingViewId, renameName, keptOrder } = context;
  const isKnown = isKnownView(context.taskViews, context.chosenViewId);
  const viewId = isKnown ? context.chosenViewId : null;
  const renaming =
    renamingViewId === null ? {} : { renaming: { viewId: renamingViewId, name: renameName } };
  const order = keptOrder.length === 0 ? {} : { manualOrder: keptOrder };
  const isKept = draft !== null || saveName !== '' || renamingViewId !== null;
  return isKept ? [{ viewId, draft, saveName, ...order, ...renaming }] : [];
}

export function toRestoredEdit({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'editRestored');
  const { viewId, draft, saveName, renaming, manualOrder: keptOrder = [] } = event.edit;
  const view = toKnownViews(context.taskViews).find(item => item.id === viewId);
  const openedQuery = view === undefined ? null : { filter: view.filter, sorts: view.sorts };
  const renamed = context.taskViews.find(item => item.id === renaming?.viewId);
  const rename =
    renamed === undefined || renaming === undefined
      ? {}
      : { renamingViewId: renamed.id, renameName: renaming.name };
  const openedOrder = toSavedOrder(context.taskViews, view?.id ?? null);
  const opened = { chosenViewId: view?.id ?? null, openedQuery, openedOrder };
  return { ...opened, draft, saveName, keptOrder, ...rename };
}

export function toPendingTaskViewSave(
  context: TaskViewPickerContext,
  isPending: boolean
): UpdateTaskViewRequest[] {
  const { unsavedView } = context;
  const isSaveDue = isPending && isChosenViewSaved(context) && unsavedView !== null;
  return isSaveDue ? [unsavedView] : [];
}

export function createTaskViewAutosaveRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, UpdateTaskViewRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskViewAutosave(taskViewApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

function toUnsavedViewInput({
  context,
}: {
  context: TaskViewPickerContext;
}): UpdateTaskViewRequest {
  const { unsavedView } = context;
  if (unsavedView === null) {
    throw new Error('A task view autosave started with no unsaved view');
  }

  return unsavedView;
}

async function attemptTaskViewAutosave(
  taskViewApi: TaskViewApiInterface,
  request: UpdateTaskViewRequest,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    const result = await taskViewApi.updateTaskView(request, signal);
    return result.type === 'saved'
      ? { type: 'viewAutosaved', view: result.view }
      : { type: 'autosaveMissing' };
  } catch {
    return { type: 'autosaveFailed' };
  }
}
