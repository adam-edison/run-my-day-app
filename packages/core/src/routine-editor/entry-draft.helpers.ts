import { hasRoutine } from '../routine/routine-nesting.helpers';
import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import { type EntryContent, type EntryDraft, matchingEntryLimit } from './routine-editor.domain';

export function toEntryDrafts(entries: Routine['entries']): EntryDraft[] {
  return entries.map(entry =>
    'task' in entry
      ? { key: entry.id, task: entry.task }
      : { key: entry.id, routine: entry.routine }
  );
}

export function addEntryDraft(
  entries: EntryDraft[],
  content: EntryContent,
  key: string
): EntryDraft[] {
  return [...entries, { key, ...content }];
}

export function removeEntryDrafts(entries: EntryDraft[], keys: string[]): EntryDraft[] {
  return entries.filter(entry => !keys.includes(entry.key));
}

export function refreshEntryDrafts(
  entries: EntryDraft[],
  tasks: Task[],
  routines: Routine[]
): EntryDraft[] {
  return entries.flatMap((entry): EntryDraft[] => {
    if ('task' in entry) {
      const task = tasks.find(({ id }) => id === entry.task.id);
      return task === undefined ? [] : [{ key: entry.key, task }];
    }

    const routine = routines.find(({ id }) => id === entry.routine.id);
    return routine === undefined ? [] : [{ key: entry.key, routine }];
  });
}

export function toMatchingTasks(tasks: Task[], text: string): Task[] {
  return toMatches(tasks, text, task => task.title);
}

export function toMatchingRoutines(routines: Routine[], routineId: string, text: string) {
  const choices = routines.filter(routine => !hasRoutine(routine, routineId));
  return toMatches(choices, text, routine => routine.name);
}

function toMatches<Item>(items: Item[], text: string, readName: (item: Item) => string): Item[] {
  const searched = text.trim().toLocaleLowerCase();

  if (searched === '') {
    return [];
  }

  const matches = items.filter(item => readName(item).toLocaleLowerCase().includes(searched));
  return matches.slice(0, matchingEntryLimit);
}
