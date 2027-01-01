import type { Routine } from '../routine/routine.domain';
import { toRoutineSettings } from '../routine/routine-settings.helpers';
import { toUnarchivedTasks } from '../task-view/task-view-tasks.helpers';
import {
  type EntryContent,
  type EntryDraft,
  type EntrySources,
  type MatchingEntriesInput,
  type RoutineDraft,
} from './routine-editor.domain';

export function toRoutineDraft(routine: Routine): RoutineDraft {
  const { name, entries } = routine;
  return { name, ...toRoutineSettings(routine), entries: toEntryDrafts(entries) };
}

export function addEntryDraft(
  entries: EntryDraft[],
  content: EntryContent,
  key: string
): EntryDraft[] {
  return [...entries, { key, ...content }];
}

export function refreshEntryDrafts(
  entries: EntryDraft[],
  { tasks, routines, views }: EntrySources
): EntryDraft[] {
  return entries.flatMap((entry): EntryDraft[] => {
    if ('task' in entry) {
      const task = tasks.find(({ id }) => id === entry.task.id);
      return task === undefined ? [] : [{ key: entry.key, task }];
    }

    if ('view' in entry) {
      const view = views.find(({ id }) => id === entry.view.id);
      return view === undefined ? [] : [{ key: entry.key, view }];
    }

    const routine = routines.find(({ id }) => id === entry.routine.id);
    return routine === undefined ? [] : [{ key: entry.key, routine }];
  });
}

export function toMatchingEntries({ tasks, routines, views, text }: MatchingEntriesInput) {
  const searched = text.trim().toLocaleLowerCase();
  const taskMatches = toUnarchivedTasks(tasks)
    .filter(task => isMatch(task.title, searched))
    .map(task => ({ task }));
  const routineMatches = routines
    .filter(routine => !routine.isArchived && isMatch(routine.name, searched))
    .map(routine => ({ routine }));
  const viewMatches = views.filter(view => isMatch(view.name, searched)).map(view => ({ view }));
  const matches: EntryContent[] = [...taskMatches, ...routineMatches, ...viewMatches];
  return matches;
}

function toEntryDrafts(entries: Routine['entries']): EntryDraft[] {
  return entries.map(({ id: key, ...content }) => ({ key, ...content }));
}

function isMatch(name: string, searched: string): boolean {
  return name.toLocaleLowerCase().includes(searched);
}
