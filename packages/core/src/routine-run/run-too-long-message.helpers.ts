import type { TooLongStep } from '../task-view/task-view-limit.domain';
import type { RoutineRunSnapshot } from './routine-run.domain';
import type { ListedRun, RunMessage } from './run-list.domain';
import { listTooLongRunSteps } from './run-too-long.helpers';

export function listFirstTooLongMessages({ context }: RoutineRunSnapshot): RunMessage[] {
  const steps = listTooLongRunSteps(context);
  return toMessages(steps);
}

export function listTooLongMessages(
  runs: ListedRun[],
  changedId: string,
  { context }: RoutineRunSnapshot
): RunMessage[] {
  const changed = runs.filter(run => run.actor.id === changedId);
  return changed.flatMap(({ snapshot }) => {
    const known = listTooLongRunSteps(snapshot.context).map(({ stepId }) => stepId);
    const steps = listTooLongRunSteps(context).filter(({ stepId }) => !known.includes(stepId));
    return toMessages(steps);
  });
}

export function isNextStepStarted(
  runs: ListedRun[],
  changedId: string,
  { context }: RoutineRunSnapshot
): boolean {
  return runs.some(
    ({ actor, snapshot }) =>
      actor.id === changedId && snapshot.context.currentIndex !== context.currentIndex
  );
}

function toMessages(steps: TooLongStep[]): RunMessage[] {
  return steps.length === 0 ? [] : [{ type: 'stepsTooLong', steps }];
}
