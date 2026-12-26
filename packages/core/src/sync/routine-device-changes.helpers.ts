import { toRoutineUpdate } from '../routine/routine-update.helpers';
import {
  type SavedEntries,
  type SavedRoutine,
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

  const before = saved.routinesById.get(request.id);
  const result = toRoutineUpdate(request, saved);

  if (result.type === 'refused' || before === undefined) {
    const rejection = result.type === 'refused' ? result.refusal.rejection : 'notFound';
    return { type: 'rejected', rejection };
  }

  const { name } = result.update;
  const entries = result.update.entries.map(entry => ({ ...entry, id: entry.id ?? createId() }));
  return { type: 'changed', routine: { ...before, name, entries } };
}

export function applyRoutineArchive(before: SavedRoutine, isArchived: boolean): SavedRoutine {
  return { ...before, isArchived };
}
