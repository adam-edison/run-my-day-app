import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { LimitParts } from '@run-my-day/core/task-view';

import type { PageListMove } from '../navigation/page-list-drag.domain';
import type { TaskListEntry } from './task.domain';

export function toTaskListEntries({
  within,
  after,
  otherDays,
}: LimitParts<TaskListItem>): TaskListEntry[] {
  return [
    ...within.map(toTaskEntry),
    ...toPartEntries('afterLimit', after),
    ...toPartEntries('otherDays', otherDays),
  ];
}

export function toEntryKey(entry: TaskListEntry): string {
  return entry.type === 'task' ? entry.task.id : entry.type;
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

function toPartEntries(type: 'afterLimit' | 'otherDays', tasks: TaskListItem[]): TaskListEntry[] {
  return tasks.length === 0 ? [] : [{ type }, ...tasks.map(toTaskEntry)];
}

function toTaskEntry(task: TaskListItem, index: number): TaskListEntry {
  return { type: 'task', task, isStriped: index % 2 === 1 };
}

function listTasks(entries: TaskListEntry[]): TaskListItem[] {
  return entries.flatMap(entry => (entry.type === 'task' ? [entry.task] : []));
}
