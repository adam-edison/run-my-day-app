import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import type { EntryDraft } from './routine-editor.domain';

export function toEntryDrafts(entries: Routine['entries']): EntryDraft[] {
  return entries.map(({ id, task }) => ({ key: id, task }));
}

export function addEntryDraft(entries: EntryDraft[], task: Task, key: string): EntryDraft[] {
  return [...entries, { key, task }];
}

export function removeEntryDrafts(entries: EntryDraft[], keys: string[]): EntryDraft[] {
  return entries.filter(entry => !keys.includes(entry.key));
}

export function toMatchingTasks(tasks: Task[], text: string): Task[] {
  const searched = text.trim().toLocaleLowerCase();

  if (searched === '') {
    return [];
  }

  return tasks.filter(task => task.title.toLocaleLowerCase().includes(searched));
}
