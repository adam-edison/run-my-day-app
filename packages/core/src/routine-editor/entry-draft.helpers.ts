import type { RoutineEntry, RoutineEntryRequest } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import type { EntryDraft } from './routine-editor.domain';

export function toEntryDrafts(entries: RoutineEntry[]): EntryDraft[] {
  return entries.map(entry => ({ key: entry.id, ...entry }));
}

export function addEntryDraft(entries: EntryDraft[], task: Task, key: string): EntryDraft[] {
  return [...entries, { key, task }];
}

export function moveEntryDraft(entries: EntryDraft[], key: string, toIndex: number): EntryDraft[] {
  const entry = entries.find(candidate => candidate.key === key);
  const isInRange = toIndex >= 0 && toIndex < entries.length;

  if (entry === undefined || !isInRange) {
    return entries;
  }

  const remaining = entries.filter(candidate => candidate.key !== key);
  return [...remaining.slice(0, toIndex), entry, ...remaining.slice(toIndex)];
}

export function removeEntryDraft(entries: EntryDraft[], key: string): EntryDraft[] {
  return entries.filter(entry => entry.key !== key);
}

export function toEntryRequests(entries: EntryDraft[]): RoutineEntryRequest[] {
  return entries.map(({ id, task }) =>
    id === undefined ? { taskId: task.id } : { id, taskId: task.id }
  );
}
