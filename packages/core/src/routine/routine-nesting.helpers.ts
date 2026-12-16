import { isRoutineTooLong } from './routine-estimate.helpers';
import {
  type DeepRoutine,
  type EstimatedEntry,
  type EstimatedRoutine,
  maxRoutineDepth,
  routineDepthLimitMessage,
  type RoutineSaveProblem,
  routineTooLongMessage,
} from './routine.domain';

const nameList = new Intl.ListFormat('en', { type: 'conjunction' });

export function findSaveProblems(
  draft: EstimatedRoutine,
  routines: EstimatedRoutine[]
): RoutineSaveProblem[] {
  const cycle = findRoutineCycle(draft);

  if (cycle.length > 0) {
    return [{ rejection: 'containsItself', message: toRoutineCycleMessage(cycle) }];
  }

  const tooDeep = findTooDeepRoutines(draft, routines);

  if (tooDeep.length > 0) {
    return [{ rejection: 'tooDeep', message: toTooDeepMessage(tooDeep) }];
  }

  if (isRoutineTooLong(draft.entries)) {
    return [{ rejection: 'tooLong', message: routineTooLongMessage }];
  }

  const containers = findTooLongContainers(draft, routines);
  return containers.length === 0
    ? []
    : [{ rejection: 'tooLong', message: toContainerTooLongMessage(containers) }];
}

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
  const changed = toChangedContainers(draft, routines);
  const tooLong = changed.filter(routine => isRoutineTooLong(routine.entries));
  return tooLong.map(routine => routine.name);
}

export function toContainerTooLongMessage(names: string[]): string {
  return `${nameList.format(names)} would be longer than 24 hours.`;
}

export function findTooDeepRoutines(
  draft: EstimatedRoutine,
  routines: EstimatedRoutine[]
): DeepRoutine[] {
  const changed = [draft, ...toChangedContainers(draft, routines)];
  const depths = changed.map(routine => ({ name: routine.name, depth: toRoutineDepth(routine) }));
  return depths.filter(routine => routine.depth > maxRoutineDepth);
}

export function toTooDeepMessage(routines: DeepRoutine[]): string {
  const parts = routines.map(({ name, depth }) => `${name} would be ${depth} deep`);
  return `${routineDepthLimitMessage} ${nameList.format(parts)}.`;
}

function toRoutineDepth(routine: EstimatedRoutine): number {
  const innerDepths = routine.entries.flatMap(entry =>
    'routine' in entry ? [toRoutineDepth(entry.routine)] : []
  );
  return 1 + Math.max(0, ...innerDepths);
}

function toChangedContainers(draft: EstimatedRoutine, routines: EstimatedRoutine[]) {
  const containers = routines.filter(
    routine => routine.id !== draft.id && hasRoutine(routine, draft.id)
  );
  return containers.map(routine => withDraft(routine, draft));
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
