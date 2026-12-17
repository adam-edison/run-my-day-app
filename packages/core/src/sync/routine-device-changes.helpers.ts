import { findRoutineUpdateRefusals } from '../routine/routine-entries.helpers';
import {
  type SavedEntries,
  type SavedRoutine,
  type SavedRoutineEntry,
  type UpdateRoutineRequest,
  updateRoutineRequestSchema,
} from '../routine/routine.domain';
import type { DeviceRoutineChange } from './device-changes.domain';

export function applyRoutineSave(
  request: UpdateRoutineRequest,
  saved: SavedEntries,
  createId: () => string
): DeviceRoutineChange {
  if (!updateRoutineRequestSchema.safeParse(request).success) {
    return { type: 'rejected', rejection: 'invalidName' };
  }

  const [refusal] = findRoutineUpdateRefusals(request, saved);
  const before = saved.routinesById.get(request.id);

  if (refusal !== undefined || before === undefined) {
    return { type: 'rejected', rejection: refusal?.rejection ?? 'notFound' };
  }

  const entries = request.entries.map(entry => ({ ...entry, id: createId() }));
  return { type: 'changed', routine: { ...before, name: request.name, entries } };
}

export function withoutDeletedEntries(routines: SavedRoutine[], deletedId: string): SavedRoutine[] {
  const kept = routines.filter(routine => routine.id !== deletedId);
  return kept.map(routine => {
    const entries = routine.entries.filter(entry => !isEntryOf(entry, deletedId));
    return { ...routine, entries };
  });
}

function isEntryOf(entry: SavedRoutineEntry, id: string): boolean {
  return 'taskId' in entry ? entry.taskId === id : entry.routineId === id;
}
