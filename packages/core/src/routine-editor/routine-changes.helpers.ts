import { findRoutineCycle } from '../routine/routine-cycle.helpers';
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

export function findDraftCycle(id: string, { name, entries }: RoutineDraft): string[] {
  return findRoutineCycle({ id, name: name.trim(), entries });
}

export function hasRoutineChanges(routine: Routine, { name, entries }: RoutineDraft): boolean {
  const saved = JSON.stringify({ name: routine.name, entries: toEntryRequests(routine.entries) });
  const draft = JSON.stringify({ name, entries: toEntryRequests(entries) });
  return saved !== draft;
}
