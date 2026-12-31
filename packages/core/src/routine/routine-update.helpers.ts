import { applyEntryListChanges, isSameValue } from '../change/item-changes.helpers';
import type { TaskView } from '../task-view/task-view.domain';
import { findRoutineUpdateRefusals } from './routine-entries.helpers';
import type {
  RoutineEntryRequest,
  RoutineEntryUpdate,
  RoutineUpdateResult,
  SavedEntries,
  SavedRoutine,
  SavedRoutineEntry,
  UpdateRoutineRequest,
} from './routine.domain';

export function toRoutineUpdate<View extends TaskView>(
  request: UpdateRoutineRequest,
  saved: SavedEntries<View>
): RoutineUpdateResult {
  const before = saved.routinesById.get(request.id);

  if (before === undefined) {
    return { type: 'refused', refusal: { rejection: 'notFound', message: null } };
  }

  const { id, name = before.name, music = before.music } = request;
  const { announcesStart = before.announcesStart, announcesEnd = before.announcesEnd } = request;
  const entries = toRequestedEntries(before, request);
  const update = { id, name, announcesStart, announcesEnd, music, entries };
  const [refusal] = findRoutineUpdateRefusals(update, saved);
  return refusal === undefined ? { type: 'update', update } : { type: 'refused', refusal };
}

export function toEntryContentRequest(entry: RoutineEntryRequest): RoutineEntryRequest {
  if ('taskViewId' in entry) {
    return { taskViewId: entry.taskViewId };
  }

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
    : applyEntryListChanges(savedEntries, entryChanges);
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
