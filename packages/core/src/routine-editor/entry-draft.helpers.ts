import {
  defaultEntryLoopCount,
  type RoutineEntry,
  type RoutineEntryRequest,
} from '../routine/routine.domain';
import type { EntryContent, EntryDraft, SavableEntry } from './routine-editor.domain';

export function toEntryDrafts(entries: RoutineEntry[]): EntryDraft[] {
  return entries.map(entry => ({ key: entry.id, ...entry }));
}

export function addEntryDraft(
  entries: EntryDraft[],
  content: EntryContent,
  key: string
): EntryDraft[] {
  return [...entries, { key, loopCount: defaultEntryLoopCount, ...content }];
}

export function moveEntryDraft(entries: EntryDraft[], key: string, toIndex: number): EntryDraft[] {
  const entry = entries.find(candidate => candidate.key === key);
  const isInRange = toIndex >= 0 && toIndex < entries.length;

  if (entry === undefined || !isInRange) {
    return entries;
  }

  const remaining = entries.filter(candidate => candidate.key !== key);
  return [...remaining.slice(0, toIndex), entry, ...remaining.slice(toIndex)];
}

export function changeEntryLoopCountDraft(
  entries: EntryDraft[],
  key: string,
  loopCount: number
): EntryDraft[] {
  return entries.map(entry => (entry.key === key ? { ...entry, loopCount } : entry));
}

export function removeEntryDraft(entries: EntryDraft[], key: string): EntryDraft[] {
  return entries.filter(entry => entry.key !== key);
}

export function toEntryRequests(entries: SavableEntry[]): RoutineEntryRequest[] {
  return entries.map(toEntryRequest);
}

function toEntryRequest(entry: SavableEntry): RoutineEntryRequest {
  const idPart = entry.id === undefined ? {} : { id: entry.id };
  const { loopCount } = entry;

  if ('task' in entry) {
    return { ...idPart, loopCount, taskId: entry.task.id };
  }

  return { ...idPart, loopCount, routineId: entry.routine.id };
}
