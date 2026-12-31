import {
  type NestedRoutine,
  maxRoutineDepth,
  routineContainsItselfMessage,
  routineDepthLimitMessage,
  type RoutineSaveProblem,
} from './routine.domain';

export function findSaveProblems(
  draft: NestedRoutine,
  routines: NestedRoutine[]
): RoutineSaveProblem[] {
  if (hasRoutine(draft, draft.id)) {
    return [{ rejection: 'containsItself', message: routineContainsItselfMessage }];
  }

  if (isTooDeep(draft, routines)) {
    return [{ rejection: 'tooDeep', message: routineDepthLimitMessage }];
  }

  return [];
}

function hasRoutine(routine: NestedRoutine, routineId: string): boolean {
  return routine.entries.some(
    entry =>
      'routine' in entry && (entry.routine.id === routineId || hasRoutine(entry.routine, routineId))
  );
}

function isTooDeep(draft: NestedRoutine, routines: NestedRoutine[]): boolean {
  const changed = [draft, ...toChangedContainers(draft, routines)];
  return changed.some(routine => toRoutineDepth(routine) > maxRoutineDepth);
}

function toRoutineDepth(routine: NestedRoutine): number {
  const innerDepths = routine.entries.flatMap(entry =>
    'routine' in entry ? [toRoutineDepth(entry.routine)] : []
  );
  return 1 + Math.max(0, ...innerDepths);
}

function toChangedContainers(draft: NestedRoutine, routines: NestedRoutine[]) {
  const containers = routines.filter(
    routine => routine.id !== draft.id && hasRoutine(routine, draft.id)
  );
  return containers.map(routine => withDraft(routine, draft));
}

function withDraft(routine: NestedRoutine, draft: NestedRoutine): NestedRoutine {
  const entries = routine.entries.map((entry): NestedRoutine['entries'][number] => {
    if (!('routine' in entry)) {
      return entry;
    }

    return entry.routine.id === draft.id
      ? { routine: draft }
      : { routine: withDraft(entry.routine, draft) };
  });
  return { ...routine, entries };
}
