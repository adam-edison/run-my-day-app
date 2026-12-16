import { isRoutineTooLong } from './routine-estimate.helpers';
import type { EstimatedEntry, EstimatedRoutine } from './routine.domain';

const nameList = new Intl.ListFormat('en', { type: 'conjunction' });

export function findRoutineCycle(routine: EstimatedRoutine): string[] {
  const path = findPathTo(routine.id, routine.entries);
  return path.length === 0 ? [] : [routine.name, ...path];
}

export function toRoutineCycleMessage(cycle: string[]): string {
  return `${cycle[0]} would contain itself: ${cycle.join(' → ')}.`;
}

export function hasRoutine(routine: EstimatedRoutine, routineId: string): boolean {
  return routine.id === routineId || findPathTo(routineId, routine.entries).length > 0;
}

export function findTooLongContainers(
  draft: EstimatedRoutine,
  routines: EstimatedRoutine[]
): string[] {
  const containers = routines.filter(
    routine => routine.id !== draft.id && hasRoutine(routine, draft.id)
  );
  const changed = containers.map(routine => withDraft(routine, draft));
  const tooLong = changed.filter(routine => isRoutineTooLong(routine.entries));
  return tooLong.map(routine => routine.name);
}

export function toContainerTooLongMessage(names: string[]): string {
  return `${nameList.format(names)} would be longer than 24 hours.`;
}

function findPathTo(routineId: string, entries: EstimatedEntry[]): string[] {
  for (const entry of entries) {
    if ('task' in entry) {
      continue;
    }

    const { id, name, entries: innerEntries } = entry.routine;

    if (id === routineId) {
      return [name];
    }

    const path = findPathTo(routineId, innerEntries);

    if (path.length > 0) {
      return [name, ...path];
    }
  }

  return [];
}

function withDraft(routine: EstimatedRoutine, draft: EstimatedRoutine): EstimatedRoutine {
  const entries = routine.entries.map((entry): EstimatedEntry => {
    if ('task' in entry) {
      return entry;
    }

    return entry.routine.id === draft.id
      ? { routine: draft }
      : { routine: withDraft(entry.routine, draft) };
  });
  return { ...routine, entries };
}
