import { type Routine, routineChangesSchema } from '../routine/routine.domain';
import { toEntryRequests } from './entry-draft.helpers';
import type { RoutineDraft } from './routine-editor.domain';

export function parseRoutineChanges({ name, entries }: RoutineDraft) {
  const entryRequests = toEntryRequests(entries);
  return routineChangesSchema.safeParse({ name, entries: entryRequests });
}

export function toRoutineChanges({ name, entries }: RoutineDraft) {
  const entryRequests = toEntryRequests(entries);
  return routineChangesSchema.parse({ name, entries: entryRequests });
}

export function hasRoutineChanges(routine: Routine, { name, entries }: RoutineDraft): boolean {
  const savedEntries = routine.entries.map(({ id, task }) => ({ id, taskId: task.id }));
  const saved = JSON.stringify({ name: routine.name, entries: savedEntries });
  const draft = JSON.stringify({ name, entries: toEntryRequests(entries) });

  return saved !== draft;
}
