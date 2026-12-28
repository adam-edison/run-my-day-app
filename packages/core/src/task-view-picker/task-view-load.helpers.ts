import { assertEvent, fromCallback } from 'xstate';

import type { TaskView } from '../task-view/task-view.domain';
import { isKnownView } from './picked-tasks.helpers';
import { toViewsWithoutMissing } from './missing-task-view.helpers';
import { taskViewManageEvents } from './task-view-manage.helpers';
import { toViewsWithUnsavedOrders } from './task-view-order.helpers';
import { taskViewSaveWindowEvents } from './task-view-save.helpers';
import type {
  TaskViewApiInterface,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
} from './task-view-picker.domain';

export const taskViewReloadState = {
  invoke: { src: 'loadTaskViews' },
  on: {
    ...taskViewManageEvents,
    ...taskViewSaveWindowEvents,
    loaded: { target: 'ready', actions: 'recordLoadedViews' },
    loadFailed: 'loadFailed',
    refreshed: { target: 'reloading', reenter: true },
  },
} as const;

export function toLoadedViews({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'loaded');
  const taskViews = toViewsWithUnsavedOrders(event.taskViews, context.unsavedOrders);
  const { labels } = context;
  const missing = isKnownView({ taskViews, labels }, context.chosenViewId)
    ? {}
    : toViewsWithoutMissing(context, context.chosenViewId);
  const { renamingViewId } = context;
  const isRenamedViewMissing =
    context.isRenamedViewMissing || (renamingViewId !== null && !isKept(taskViews, renamingViewId));
  const deletingViewId = isKept(taskViews, context.deletingViewId) ? context.deletingViewId : null;
  return { ...missing, taskViews, isRenamedViewMissing, deletingViewId };
}

export function createTaskViewLoadRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskViewLoad(taskViewApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskViewLoad(
  taskViewApi: TaskViewApiInterface,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    const taskViews = await taskViewApi.listTaskViews(signal);
    return { type: 'loaded', taskViews };
  } catch {
    return { type: 'loadFailed' };
  }
}

function isKept(taskViews: TaskView[], id: string | null): boolean {
  return taskViews.some(view => view.id === id);
}
