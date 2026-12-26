import { applyItemChanges, isSameValue, toOrderedItems } from '../change/item-changes.helpers';
import { findRoutineUpdateRefusals } from './routine-entries.helpers';
import type {
  EntryChanges,
  RoutineEntryRequest,
  RoutineEntryUpdate,
  RoutineUpdateResult,
  SavedEntries,
  SavedRoutine,
  SavedRoutineEntry,
  UpdateRoutineRequest,
} from './routine.domain';

export function toRoutineUpdate(
  request: UpdateRoutineRequest,
  saved: SavedEntries
): RoutineUpdateResult {
  const before = saved.routinesById.get(request.id);

  if (before === undefined) {
    return { type: 'refused', refusal: { rejection: 'notFound', message: null } };
  }

  const { id, name = before.name } = request;
  const update = { id, name, entries: toRequestedEntries(before, request) };
  const [refusal] = findRoutineUpdateRefusals(update, saved);
  return refusal === undefined ? { type: 'update', update } : { type: 'refused', refusal };
}

export function toEntryContentRequest(entry: RoutineEntryRequest): RoutineEntryRequest {
  return 'taskId' in entry ? { taskId: entry.taskId } : { routineId: entry.routineId };
}

function toRequestedEntries(
  { entries: savedEntries }: SavedRoutine,
  { entries, entryChanges }: UpdateRoutineRequest
): RoutineEntryUpdate[] {
  if (entries !== undefined) {
    return withKeptIds(entries, savedEntries);
  }

  return entryChanges === undefined
    ? savedEntries
    : applyEntryChanges(savedEntries, { ...entryChanges, changed: [] });
}

function applyEntryChanges(
  savedEntries: SavedRoutineEntry[],
  { order, ...changes }: EntryChanges & { changed: [] }
): SavedRoutineEntry[] {
  const entries = applyItemChanges(savedEntries, changes);
  return toOrderedItems(savedEntries, entries, order);
}

function withKeptIds(
  entries: RoutineEntryRequest[],
  savedEntries: SavedRoutineEntry[]
): RoutineEntryUpdate[] {
  const unused = [...savedEntries];
  return entries.map(entry => {
    const index = unused.findIndex(saved => {
      const content = toEntryContentRequest(saved);
      return isSameValue(content, entry);
    });
    const [kept] = index === -1 ? [] : unused.splice(index, 1);
    return kept ?? entry;
  });
}
