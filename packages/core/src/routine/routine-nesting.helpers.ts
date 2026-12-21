import { isRoutineTooLong } from './routine-estimate.helpers';
import {
  type EstimatedEntry,
  type EstimatedRoutine,
  type EstimatedTask,
  maxRoutineDepth,
  routineContainsItselfMessage,
  routineDepthLimitMessage,
  type RoutineSaveProblem,
  routineTooLongMessage,
  type TaskHoldingRoutine,
} from './routine.domain';

const nameList = new Intl.ListFormat('en', { type: 'conjunction' });

export function findSaveProblems(
  draft: EstimatedRoutine,
  routines: EstimatedRoutine[]
): RoutineSaveProblem[] {
  if (hasRoutine(draft, draft.id)) {
    return [{ rejection: 'containsItself', message: routineContainsItselfMessage }];
  }

  if (isTooDeep(draft, routines)) {
    return [{ rejection: 'tooDeep', message: routineDepthLimitMessage }];
  }

  if (isRoutineTooLong(draft.entries)) {
    return [{ rejection: 'tooLong', message: routineTooLongMessage }];
  }

  const containers = findTooLongContainers(draft, routines);
  return containers.length === 0
    ? []
    : [{ rejection: 'tooLong', message: toContainerTooLongMessage(containers) }];
}

export function findTooLongContainers(
  draft: EstimatedRoutine,
  routines: EstimatedRoutine[]
): string[] {
  const changed = toChangedContainers(draft, routines);
  const tooLong = changed.filter(routine => isRoutineTooLong(routine.entries));
  return tooLong.map(routine => routine.name);
}

export function findRoutinesTooLongWithTask(
  routines: TaskHoldingRoutine[],
  task: EstimatedTask
): string[] {
  const holding = routines.filter(routine => hasTask(routine, task.id));
  const changed = holding.map(routine => withTask(routine, task));
  const tooLong = changed.filter(routine => isRoutineTooLong(routine.entries));
  return tooLong.map(routine => routine.name);
}

export function toContainerTooLongMessage(names: string[]): string {
  return `${nameList.format(names)} would be longer than 24 hours.`;
}

function hasRoutine(routine: EstimatedRoutine, routineId: string): boolean {
  return routine.entries.some(
    entry =>
      'routine' in entry && (entry.routine.id === routineId || hasRoutine(entry.routine, routineId))
  );
}

function hasTask(routine: TaskHoldingRoutine, taskId: string): boolean {
  return routine.entries.some(entry =>
    'task' in entry ? entry.task.id === taskId : hasTask(entry.routine, taskId)
  );
}

function withTask(routine: TaskHoldingRoutine, task: EstimatedTask): TaskHoldingRoutine {
  const entries = routine.entries.map(entry => {
    if ('routine' in entry) {
      return { routine: withTask(entry.routine, task) };
    }

    return entry.task.id === task.id ? { ...entry, task: { ...entry.task, ...task } } : entry;
  });
  return { ...routine, entries };
}

function isTooDeep(draft: EstimatedRoutine, routines: EstimatedRoutine[]): boolean {
  const changed = [draft, ...toChangedContainers(draft, routines)];
  return changed.some(routine => toRoutineDepth(routine) > maxRoutineDepth);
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
