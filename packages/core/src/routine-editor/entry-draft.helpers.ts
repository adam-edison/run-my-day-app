import { hasRoutine } from '../routine/routine-nesting.helpers';
import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import {
  type EntryContent,
  type EntryDraft,
  type MatchingEntriesInput,
  matchingEntryLimit,
} from './routine-editor.domain';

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

export function toMatchingEntries({ tasks, routines, routineId, text }: MatchingEntriesInput) {
  const searched = text.trim().toLocaleLowerCase();

  if (searched === '') {
    return [];
  }

  const taskMatches = tasks.filter(task => isMatch(task.title, searched)).map(task => ({ task }));
  const choices = routines.filter(routine => !hasRoutine(routine, routineId));
  const routineMatches = choices
    .filter(routine => isMatch(routine.name, searched))
    .map(routine => ({ routine }));
  const matches: EntryContent[] = [...taskMatches, ...routineMatches];
  return matches.slice(0, matchingEntryLimit);
}

function isMatch(name: string, searched: string): boolean {
  return name.toLocaleLowerCase().includes(searched);
}
