import { assertEvent, fromCallback } from 'xstate';

import type { TaskView, UpdateTaskViewRequest } from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import {
  isChosenViewSaved,
  isKnownView,
  isSameQuery,
  toDraftQuery,
  toKnownViews,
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
  target: '#taskViewPicker.loading',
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
        deleteConfirmed: holdWhileDeleting,
      },
    },
    autosaving: {
      invoke: { src: 'autosaveTaskView', input: toUnsavedViewInput },
      on: {
        draftChanged: {},
        viewAutosaved: { target: 'checking', actions: 'recordAutosavedView' },
        autosaveRefused: 'refused',
        autosaveFailed: 'retrying',
        autosaveMissing: { target: 'checking', actions: 'recordAutosaveMissing' },
        deleteConfirmed: holdWhileDeleting,
      },
    },
    invalid: { on: { viewChosen: chooseAndCheck, refreshed: refreshWhenNotCreating } },
    retrying: {
      after: { taskViewRetryDelay: 'autosaving' },
      on: { deleteConfirmed: holdWhileDeleting },
    },
    held: { on: { deleteFailed: 'waiting' } },
    refused: { on: { viewChosen: chooseAndCheck } },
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
  return { taskViews: toReplacedViews(context.taskViews, event.view) };
}

export function toReplacedViews(taskViews: TaskView[], view: TaskView): TaskView[] {
  return taskViews.map(item => (item.id === view.id ? view : item));
}

export function toKeptTaskViewEdit(context: TaskViewPickerContext): KeptTaskViewEdit[] {
  const { draft, saveName, renamingViewId, renameName } = context;
  const isKnown = isKnownView(context.taskViews, context.chosenViewId);
  const viewId = isKnown ? context.chosenViewId : null;
  const renaming =
    renamingViewId === null ? {} : { renaming: { viewId: renamingViewId, name: renameName } };
  const isKept = draft !== null || saveName !== '' || renamingViewId !== null;
  return isKept ? [{ viewId, draft, saveName, ...renaming }] : [];
}

export function toRestoredEdit({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'editRestored');
  const { viewId, draft, saveName, renaming } = event.edit;
  const view = toKnownViews(context.taskViews).find(item => item.id === viewId);
  const openedQuery = view === undefined ? null : { filter: view.filter, sorts: view.sorts };
  const renamed = context.taskViews.find(item => item.id === renaming?.viewId);
  const rename =
    renamed === undefined || renaming === undefined
      ? {}
      : { renamingViewId: renamed.id, renameName: renaming.name };
  return { chosenViewId: view?.id ?? null, openedQuery, draft, saveName, ...rename };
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
    if (result.type === 'saved') {
      return { type: 'viewAutosaved', view: result.view };
    }

    return result.type === 'missing' ? { type: 'autosaveMissing' } : { type: 'autosaveRefused' };
  } catch {
    return { type: 'autosaveFailed' };
  }
}
