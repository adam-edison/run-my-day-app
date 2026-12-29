import type { Routine } from '../routine/routine.domain';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type { Task } from '../task/task.domain';
import { toUnarchivedTasks } from '../task-view/task-view-tasks.helpers';
import {
  type EntryContent,
  type EntryDraft,
  type MatchingEntriesInput,
  type RoutineDraft,
} from './routine-editor.domain';

export function toRoutineDraft(routine: Routine): RoutineDraft {
  const { name, announcesStart, announcesEnd, entries } = routine;
  return {
    name,
    announcesStart: isAnnouncementOn(announcesStart),
    announcesEnd: isAnnouncementOn(announcesEnd),
    entries: toEntryDrafts(entries),
  };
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

export function toMatchingEntries({ tasks, routines, text }: MatchingEntriesInput) {
  const searched = text.trim().toLocaleLowerCase();
  const taskMatches = toUnarchivedTasks(tasks)
    .filter(task => isMatch(task.title, searched))
    .map(task => ({ task }));
  const routineMatches = routines
    .filter(routine => !routine.isArchived && isMatch(routine.name, searched))
    .map(routine => ({ routine }));
  const matches: EntryContent[] = [...taskMatches, ...routineMatches];
  return matches;
}

function toEntryDrafts(entries: Routine['entries']): EntryDraft[] {
  return entries.map(entry =>
    'task' in entry
      ? { key: entry.id, task: entry.task }
      : { key: entry.id, routine: entry.routine }
  );
}

function isMatch(name: string, searched: string): boolean {
  return name.toLocaleLowerCase().includes(searched);
}
