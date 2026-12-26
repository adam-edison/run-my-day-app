import { Temporal } from 'temporal-polyfill';

import {
  manualSortProperty,
  type OpenedOrder,
  type PlacedTask,
  type TaskMove,
  type TaskViewSort,
} from './task-view.domain';

export function isManualSort(sorts: TaskViewSort[]): boolean {
  return sorts.some(sort => sort.property === manualSortProperty);
}

export function toManuallyOrderedTasks<ViewTask extends PlacedTask>(
  tasks: ViewTask[],
  manualOrder: string[]
): ViewTask[] {
  const taskPairs = tasks.map(task => [task.id, task] as const);
  const tasksById = new Map(taskPairs);
  const placedTasks = manualOrder.flatMap(id => tasksById.get(id) ?? []);
  return [...placedTasks, ...toJoinedTasks(tasks, manualOrder)];
}

export function toJoinedTasks<ViewTask extends PlacedTask>(
  tasks: ViewTask[],
  manualOrder: string[]
): ViewTask[] {
  const placedIds = new Set(manualOrder);
  const joinedTasks = tasks.filter(task => !placedIds.has(task.id));
  return joinedTasks.sort(compareByCreation);
}

export function toOrderWithJoinedTasks(manualOrder: string[], taskIds: string[]): string[] {
  const uniqueIds = new Set([...manualOrder, ...taskIds]);
  return [...uniqueIds];
}

export function toOrderAfterMove(
  manualOrder: string[],
  { shownTaskIds, taskId, toIndex }: TaskMove
): string[] {
  const order = toOrderWithJoinedTasks(manualOrder, shownTaskIds);
  const otherShownIds = shownTaskIds.filter(id => id !== taskId);
  const taskAbove = otherShownIds[toIndex - 1];
  const neighbor = taskAbove ?? otherShownIds[0];

  if (shownTaskIds.indexOf(taskId) === toIndex || neighbor === undefined) {
    return order;
  }

  const otherIds = order.filter(id => id !== taskId);
  const place = otherIds.indexOf(neighbor) + (taskAbove === undefined ? 0 : 1);
  return [...otherIds.slice(0, place), taskId, ...otherIds.slice(place)];
}

export function toResetOrder(opened: OpenedOrder, manualOrder: string[]): string[] {
  const hadManualOrder = isManualSort(opened.sorts) || opened.manualOrder.length > 0;
  return hadManualOrder ? toOrderWithJoinedTasks(opened.manualOrder, manualOrder) : [];
}

export function toLastOrder(manualOrder: string[], shownTasks: PlacedTask[]): string[] {
  const joinedIds = toJoinedTasks(shownTasks, manualOrder).map(task => task.id);
  return toOrderWithJoinedTasks(manualOrder, joinedIds);
}

export function isLastOrderDifferent(manualOrder: string[], shownTasks: PlacedTask[]): boolean {
  const lastShown = toManuallyOrderedTasks(shownTasks, manualOrder);
  const isChanged = lastShown.some((task, index) => task.id !== shownTasks[index]?.id);
  return manualOrder.length > 0 && isChanged;
}

export function compareByCreation(first: PlacedTask, second: PlacedTask): number {
  return Temporal.Instant.compare(first.createdAt, second.createdAt);
}
