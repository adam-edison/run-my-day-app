import { assertEvent, fromCallback } from 'xstate';

import type { TaskView, UpdateTaskViewRequest } from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import { isChosenViewSaved, isSameQuery, toDraftQuery } from './picked-tasks.helpers';
import type {
  KeptTaskViewEdit,
  TaskViewApiInterface,
  TaskViewPickerContext,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
} from './task-view-picker.domain';

const chooseAndCheck = { target: 'checking', actions: 'recordChosenView' } as const;

const refreshWhenNotCreating = {
  guard: 'isNotCreating',
  target: '#taskViewPicker.loading',
} as const;

export const taskViewAutosaveRegion = {
  initial: 'checking',
  on: {
    draftChanged: [
      { guard: 'isOnAllTasks', target: '.saved' },
      { guard: 'isDraftSaved', target: '.saved', actions: 'clearDraft' },
      { guard: 'isDraftUnfinished', target: '.invalid' },
      { target: '.waiting', reenter: true, actions: 'recordUnsavedView' },
    ],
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
      on: { viewChosen: { target: 'autosaving', actions: 'recordChosenView' } },
    },
    autosaving: {
      invoke: { src: 'autosaveTaskView', input: toUnsavedViewInput },
      on: {
        draftChanged: {},
        viewAutosaved: { target: 'checking', actions: 'recordAutosavedView' },
        autosaveRefused: 'refused',
        autosaveFailed: 'retrying',
      },
    },
    invalid: { on: { viewChosen: chooseAndCheck, refreshed: refreshWhenNotCreating } },
    retrying: { after: { taskViewRetryDelay: 'autosaving' } },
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
  const unsavedView =
    chosenView === undefined ? null : { ...query, id: chosenView.id, name: chosenView.name };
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
  const { draft, saveName } = context;
  const viewId = isChosenViewSaved(context) ? context.chosenViewId : null;
  return draft === null && saveName === '' ? [] : [{ viewId, draft, saveName }];
}

export function toRestoredEdit({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'editRestored');
  const { viewId, draft, saveName } = event.edit;
  const view = context.taskViews.find(item => item.id === viewId);
  const openedQuery = view === undefined ? null : { filter: view.filter, sorts: view.sorts };
  return { chosenViewId: view?.id ?? null, openedQuery, draft, saveName };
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
      : { type: 'autosaveRefused' };
  } catch {
    return { type: 'autosaveFailed' };
  }
}
