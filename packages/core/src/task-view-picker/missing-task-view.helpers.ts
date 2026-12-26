import { isManualSort } from '../task-view/manual-order.helpers';
import { isSameQuery, toBaseQuery, toSavedOrder } from './picked-tasks.helpers';
import type { TaskViewPickerContext, TaskViewPickerPieceInput } from './task-view-picker.domain';

export function toAutosaveMissing({ context }: TaskViewPickerPieceInput) {
  return toViewsWithoutMissing(context, context.unsavedView?.id ?? null);
}

export function toOrderMissing({ context }: TaskViewPickerPieceInput) {
  const [change] = context.unsavedOrders;
  return toViewsWithoutMissing(context, change?.request.id ?? null);
}

export function toViewsWithoutMissing(context: TaskViewPickerContext, id: string | null) {
  const taskViews = context.taskViews.filter(view => view.id !== id);
  const unsavedOrders = context.unsavedOrders.filter(({ request }) => request.id !== id);
  if (id === null || context.chosenViewId !== id) {
    return { taskViews, unsavedOrders };
  }

  const { openedQuery } = context;
  const query = toBaseQuery(context);
  const isChangedSinceOpened = openedQuery !== null && !isSameQuery(query, openedQuery);
  const isQueryKept = isChangedSinceOpened || isManualSort(query.sorts);
  return {
    taskViews,
    unsavedOrders,
    chosenViewId: null,
    draft: context.draft ?? (isQueryKept ? query : null),
    keptOrder: toSavedOrder(context.taskViews, id),
    openedQuery: null,
    openedOrder: [],
    orderQuestion: null,
    unsavedView: null,
    isDeletedElsewhere: true,
  };
}
