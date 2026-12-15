import { fromCallback } from 'xstate';

import type { UpdateTaskViewRequest } from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import { isSameQuery, toDraftQuery } from './picked-tasks.helpers';
import type {
  TaskViewApiInterface,
  TaskViewPickerContext,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
} from './task-view-picker.domain';

export const taskViewAutosaveStates = {
  waiting: {
    after: { taskViewSaveDelay: 'autosaving' },
    on: { viewChosen: { target: 'autosaving', actions: 'recordChosenView' } },
  },
  autosaving: {
    invoke: { src: 'autosaveTaskView', input: toUnsavedViewInput },
    on: {
      draftChanged: {},
      viewAutosaved: { target: 'resuming', actions: 'recordAutosavedView' },
      autosaveFailed: 'retrying',
    },
  },
  resuming: {
    always: [
      { guard: 'isDraftSent', target: 'idle', actions: 'clearDraft' },
      { guard: 'isDraftSaved', target: 'idle', actions: 'clearDraft' },
      { guard: 'isDraftUnfinished', target: 'invalid' },
      { target: 'autosaving', actions: 'recordUnsavedView' },
    ],
  },
  invalid: { on: { refreshed: '#taskViewPicker.loading' } },
  retrying: { after: { taskViewRetryDelay: 'autosaving' } },
} as const;

export const draftChangeTransitions = [
  { guard: 'isOnAllTasks' },
  { guard: 'isDraftSaved', target: '.idle', actions: 'clearDraft' },
  { guard: 'isDraftUnfinished', target: '.invalid' },
  { target: '.waiting', reenter: true, actions: 'recordUnsavedView' },
] as const;

export function isOnSavedView({ context }: TaskViewPickerPieceInput): boolean {
  return context.taskViews.some(view => view.id === context.chosenViewId);
}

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
  return hasUnfinishedCondition(toDraftQuery(context).filter);
}

export function toUnsavedView({ context }: TaskViewPickerPieceInput) {
  const chosenView = context.taskViews.find(view => view.id === context.chosenViewId);
  const query = toDraftQuery(context);
  const unsavedView =
    chosenView === undefined ? null : { ...query, id: chosenView.id, name: chosenView.name };
  return { unsavedView };
}

export function toAutosavedViews({ context, event }: TaskViewPickerPieceInput) {
  const view = event.type === 'viewAutosaved' ? event.view : null;
  const taskViews = context.taskViews.map(item => (item.id === view?.id ? view : item));
  return { taskViews };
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
    const view = await taskViewApi.updateTaskView(request, signal);
    return { type: 'viewAutosaved', view };
  } catch {
    return { type: 'autosaveFailed' };
  }
}
