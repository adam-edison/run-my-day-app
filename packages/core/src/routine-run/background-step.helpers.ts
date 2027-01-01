import type { BackgroundStep, BackgroundTask } from './background-task.domain';
import { listFirstBackgroundSteps } from './background-task.helpers';
import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import { toCurrentCountsFrom } from './run-extension.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function toBackgroundEndsAt(task: BackgroundTask): number {
  const estimateSeconds = task.steps[task.currentIndex]?.estimateSeconds ?? 0;
  return task.startedAt + estimateSeconds * MILLISECONDS_PER_SECOND + task.extendedMilliseconds;
}

export function toReturnsAt(task: BackgroundTask): number {
  const background = listFirstBackgroundSteps(task.steps);

  if (task.endedAt !== null || background.length === task.steps.length) {
    return Number.POSITIVE_INFINITY;
  }

  const later = background.slice(task.currentIndex + 1);
  const laterSeconds = later.reduce((total, step) => total + step.estimateSeconds, 0);
  return toBackgroundEndsAt(task) + laterSeconds * MILLISECONDS_PER_SECOND;
}

export function toBackgroundTimeLeft(
  { countsFrom, endsAt }: Pick<BackgroundStep, 'countsFrom' | 'endsAt'>,
  now: number
): number {
  return endsAt - Math.max(now, countsFrom);
}

export function toBackgroundSteps({
  background,
}: Pick<RoutineRunState, 'background'>): BackgroundStep[] {
  const counting = background.filter(task => task.endedAt === null);
  const steps = counting.flatMap(task => {
    const { id, startedAt, extensions, currentIndex } = task;
    return task.steps.slice(currentIndex, currentIndex + 1).map(step => ({
      id,
      stepIndex: currentIndex,
      taskId: step.taskId,
      stepId: step.stepId,
      stepTitle: step.stepTitle,
      estimateSeconds: step.estimateSeconds,
      countsFrom: toCurrentCountsFrom({ currentStartedAt: startedAt, extensions }),
      endsAt: toBackgroundEndsAt(task),
      nextSteps: task.steps.slice(currentIndex + 1, currentIndex + 2),
    }));
  });
  return steps.sort((one, other) => one.endsAt - other.endsAt);
}

export function listNextSteps(
  state: Pick<RoutineRunState, 'steps' | 'currentIndex' | 'background'>
): RunStep[] {
  const next = state.steps.slice(state.currentIndex + 1, state.currentIndex + 2);
  const returning = toBackgroundSteps(state).flatMap(({ nextSteps }) => nextSteps);
  return next.length > 0 ? next : returning.slice(0, 1);
}
