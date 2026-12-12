import type { NestedEntry, NestedRoutine } from './routine.domain';

export function findRoutineCycle(routine: NestedRoutine): string[] {
  const path = findPathTo(routine.id, routine.entries);
  return path.length === 0 ? [] : [routine.name, ...path];
}

export function toRoutineCycleMessage(cycle: string[]): string {
  return `${cycle[0]} would contain itself: ${cycle.join(' → ')}.`;
}

function findPathTo(routineId: string, entries: NestedEntry[]): string[] {
  for (const entry of entries) {
    if (!('routine' in entry)) {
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
