import type { TaskListItem } from '@run-my-day/core/task-screen';
import { type LimitParts, listTooLongSteps, type TaskViewLimit } from '@run-my-day/core/task-view';

import type { PageListMove } from '../navigation/page-list-drag.domain';
import type { TaskListEntry } from './task-list.domain';

export function toTaskListEntries(
  { tooLong, within, after, notDue }: LimitParts<TaskListItem>,
  limit: TaskViewLimit | null
): TaskListEntry[] {
  if (limit === null) {
    return within.map(toTaskEntry);
  }

  const tooLongEntries = toPartEntries('tooLong', tooLong);
  return [
    ...tooLongEntries.flatMap(entry => [entry, ...toStepEntries(entry, limit)]),
    ...toPartEntries('within', within),
    ...toPartEntries('afterLimit', after),
    ...toPartEntries('notDue', notDue),
  ];
}

export function toEntryKey(entry: TaskListEntry): string {
  if (entry.type === 'task') {
    return entry.task.id;
  }

  return entry.type === 'tooLongStep' ? `${entry.step.taskId}:${entry.step.stepId}` : entry.type;
}

export function listTaskMoves({
  items,
  item,
  toIndex,
}: PageListMove<TaskListEntry>): PageListMove<TaskListItem>[] {
  if (item.type !== 'task') {
    return [];
  }

  const { task } = item;
  const others = items.filter(entry => entry !== item);
  const entriesBefore = others.slice(0, toIndex);
  const tasksBefore = listTasks(entriesBefore);
  const tasks = listTasks(items);
  const isMoved = tasks[tasksBefore.length] !== task;
  return isMoved ? [{ items: tasks, item: task, toIndex: tasksBefore.length }] : [];
}

function toStepEntries(entry: TaskListEntry, limit: TaskViewLimit): TaskListEntry[] {
  if (entry.type !== 'task') {
    return [];
  }

  const steps = listTooLongSteps(entry.task, limit);
  const otherSteps = steps.filter(step => step.stepTitle !== step.taskTitle);
  return otherSteps.map(step => ({ type: 'tooLongStep', step }));
}

function toPartEntries(
  type: 'tooLong' | 'within' | 'afterLimit' | 'notDue',
  tasks: TaskListItem[]
): TaskListEntry[] {
  return tasks.length === 0 ? [] : [{ type }, ...tasks.map(toTaskEntry)];
}

function toTaskEntry(task: TaskListItem, index: number): TaskListEntry {
  return { type: 'task', task, isStriped: index % 2 === 1 };
}

function listTasks(entries: TaskListEntry[]): TaskListItem[] {
  return entries.flatMap(entry => (entry.type === 'task' ? [entry.task] : []));
}
