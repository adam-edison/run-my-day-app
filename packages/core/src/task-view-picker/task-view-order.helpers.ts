import { assertEvent, fromCallback } from 'xstate';

import type { Task } from '../task/task.domain';
import {
  isLastOrderDifferent,
  isManualSort,
  toJoinedTasks,
  toLastOrder,
  toOrderAfterMove,
  toOrderWithJoinedTasks,
  toResetOrder,
} from '../task-view/manual-order.helpers';
import { type ManualOrderRequest, manualSorts, type TaskView } from '../task-view/task-view.domain';
import {
  isChosenViewSaved,
  toDraftQuery,
  toManualOrder,
  toOpenedOrder,
  toViewTasks,
} from './picked-tasks.helpers';
import type {
  PickedTasksInput,
  TaskViewApiInterface,
  TaskViewOrderChange,
  TaskViewPickerContext,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
  TaskViewSaveResult,
} from './task-view-picker.domain';

export const taskViewOrderEvents = {
  manualChosen: [
    { guard: 'isOrderQuestionNeeded', actions: 'askForOrder' },
    { guard: 'isManualChoosable', actions: ['recordFirstOrder', 'announceDraftChange'] },
  ],
  lastOrderUsed: { actions: ['recordAnsweredOrder', 'announceDraftChange'] },
  screenOrderUsed: { actions: ['recordAnsweredOrder', 'announceDraftChange'] },
  manualCanceled: { actions: 'closeOrderQuestion' },
  taskMoved: { guard: 'isOnSavedView', actions: ['recordMovedTask', 'announceDraftChange'] },
  tasksJoined: { actions: 'recordJoinedTasks' },
} as const;

export const taskViewOrderRegion = {
  initial: 'saved',
  states: {
    saved: { always: { guard: 'hasUnsavedOrder', target: 'saving' } },
    saving: {
      invoke: { src: 'saveTaskViewOrder', input: toFirstOrderChange },
      on: {
        orderSaved: { target: 'saved', actions: 'recordSavedOrder' },
        orderMissing: { target: 'saved', actions: ['recordOrderMissing', 'announceDraftChange'] },
        orderSaveFailed: 'waiting',
      },
    },
    waiting: { after: { taskViewSaveDelay: 'saved' } },
  },
} as const;

export function hasUnsavedOrder({ context }: TaskViewPickerPieceInput): boolean {
  return context.unsavedOrders.length > 0;
}

export function isManualChoosable({ context }: TaskViewPickerPieceInput): boolean {
  const { sorts } = toDraftQuery(context);
  return isChosenViewSaved(context) && !isManualSort(sorts);
}

export function isOrderQuestionNeeded({ context, event }: TaskViewPickerPieceInput): boolean {
  assertEvent(event, 'manualChosen');
  const manualOrder = toManualOrder(context);
  return (
    isManualChoosable({ context, event }) && isLastOrderDifferent(manualOrder, event.shownTasks)
  );
}

export function toOrderQuestion({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'manualChosen');
  const manualOrder = toManualOrder(context);
  const lastOrder = toLastOrder(manualOrder, event.shownTasks);
  const screenOrder = event.shownTasks.map(task => task.id);
  return { orderQuestion: { lastOrder, screenOrder } };
}

export function toFirstManualOrder({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'manualChosen');
  const manualOrder = toManualOrder(context);
  const screenOrder = event.shownTasks.map(task => task.id);
  const order = manualOrder.length === 0 ? screenOrder : toLastOrder(manualOrder, event.shownTasks);
  return toManualView(context, order);
}

export function toAnsweredOrder({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, ['lastOrderUsed', 'screenOrderUsed']);
  const { orderQuestion } = context;

  if (orderQuestion === null) {
    return {};
  }

  const { lastOrder, screenOrder } = orderQuestion;
  return toManualView(context, event.type === 'lastOrderUsed' ? lastOrder : screenOrder);
}

export function hasMovableTasks(context: TaskViewPickerContext): boolean {
  const { sorts } = toDraftQuery(context);
  return isChosenViewSaved(context) && isManualSort(sorts) && context.search.trim() === '';
}

export function toMovedTask({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'taskMoved');
  const manualOrder = toManualOrder(context);
  const movedOrder = toOrderAfterMove(manualOrder, event.move);
  return withSavedOrder(context, movedOrder);
}

export function toPlacedJoinedTasks({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'tasksJoined');
  return withOrderChange(context, { type: 'addToManualOrder', request: event.request });
}

export function toResetView({ context }: TaskViewPickerPieceInput) {
  const manualOrder = toManualOrder(context);
  const opened = toOpenedOrder(context);
  const resetOrder = toResetOrder(opened, manualOrder);
  return { draft: context.openedQuery, ...withSavedOrder(context, resetOrder) };
}

export function toViewsWithUnsavedOrders(
  taskViews: TaskView[],
  unsavedOrders: TaskViewOrderChange[]
): TaskView[] {
  return unsavedOrders.reduce(toViewsWithOrderChange, taskViews);
}

export function toOrdersAfterSave({ context }: TaskViewPickerPieceInput) {
  return { unsavedOrders: context.unsavedOrders.slice(1) };
}

export function toJoinRequests<ViewTask extends Task>(
  taskViews: TaskView[],
  input: PickedTasksInput<ViewTask>
): ManualOrderRequest[] {
  const manualViews = taskViews.filter(view => isManualSort(view.sorts));
  const requests = manualViews.map(view => {
    const viewTasks = toViewTasks({ ...input, view: { ...view, limit: null } });
    const joinedTasks = toJoinedTasks(viewTasks, view.manualOrder);
    return { id: view.id, taskIds: joinedTasks.map(task => task.id) };
  });
  return requests.filter(request => request.taskIds.length > 0);
}

export function createTaskViewOrderRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, TaskViewOrderChange>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptOrderSave(taskViewApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export function saveTaskViewOrder(
  taskViewApi: TaskViewApiInterface,
  { type, request }: TaskViewOrderChange,
  signal: AbortSignal
): Promise<TaskViewSaveResult> {
  return taskViewApi[type](request, signal);
}

function toManualView(context: TaskViewPickerContext, manualOrder: string[]) {
  const draft = { ...toDraftQuery(context), sorts: manualSorts };
  return { draft, orderQuestion: null, ...withSavedOrder(context, manualOrder) };
}

function withSavedOrder(context: TaskViewPickerContext, taskIds: string[]) {
  const { chosenViewId } = context;
  const isSameOrder = toManualOrder(context).join() === taskIds.join();
  return chosenViewId === null || isSameOrder
    ? {}
    : withOrderChange(context, { type: 'saveManualOrder', request: { id: chosenViewId, taskIds } });
}

function withOrderChange(context: TaskViewPickerContext, change: TaskViewOrderChange) {
  return {
    taskViews: toViewsWithOrderChange(context.taskViews, change),
    unsavedOrders: [...context.unsavedOrders, change],
  };
}

function toViewsWithOrderChange(
  taskViews: TaskView[],
  { type, request: { id, taskIds } }: TaskViewOrderChange
): TaskView[] {
  return taskViews.map(view => {
    if (view.id !== id) {
      return view;
    }

    const isWholeOrder = type === 'saveManualOrder';
    const manualOrder = isWholeOrder ? taskIds : toOrderWithJoinedTasks(view.manualOrder, taskIds);
    return { ...view, manualOrder };
  });
}

function toFirstOrderChange({ context }: { context: TaskViewPickerContext }): TaskViewOrderChange {
  const [change] = context.unsavedOrders;

  if (change === undefined) {
    throw new Error('A manual order save started with no unsaved order');
  }

  return change;
}

async function attemptOrderSave(
  taskViewApi: TaskViewApiInterface,
  change: TaskViewOrderChange,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    const result = await saveTaskViewOrder(taskViewApi, change, signal);
    return { type: result.type === 'saved' ? 'orderSaved' : 'orderMissing' };
  } catch {
    return { type: 'orderSaveFailed' };
  }
}
