import type { LoopedStep, StepProgress } from './step-loops.domain';
import { maxTimeSpentSeconds } from './step-limits.domain';
import type { Step, StepGroup } from './task.domain';

export const freshLoops = { finishedRounds: 0, finishedLoops: 0 };

export const freshProgress: StepProgress = {
  ...freshLoops,
  status: 'ready',
  timeSpentSeconds: null,
  elapsedSeconds: undefined,
};

export function toStepProgress(step: StepProgress): StepProgress {
  const { status, timeSpentSeconds, elapsedSeconds, finishedRounds, finishedLoops } = step;
  const elapsed = elapsedSeconds === undefined ? {} : { elapsedSeconds };
  return { status, timeSpentSeconds, ...elapsed, finishedRounds, finishedLoops };
}

export function hasProgress(step: StepProgress): boolean {
  return (
    step.status !== freshProgress.status ||
    step.timeSpentSeconds !== null ||
    step.finishedRounds > 0 ||
    step.finishedLoops > 0
  );
}

export function toRoundCount(
  groupId: string | null | undefined,
  groups: Pick<StepGroup, 'id' | 'loopCount'>[]
): number {
  const group = groups.find(candidate => candidate.id === groupId);
  return group?.loopCount ?? 1;
}

export function toLoopTotal(step: Pick<LoopedStep, 'loopCount'>, roundCount: number): number {
  return step.loopCount * roundCount;
}

export function toLoopsLeft(step: LoopedStep, roundCount: number): number {
  const { round, loop } = toNextLoop(step);
  return Math.max(0, (roundCount - round) * step.loopCount - loop);
}

export function toFinishedLoopTotal(step: LoopedStep, roundCount: number): number {
  return toLoopTotal(step, roundCount) - toLoopsLeft(step, roundCount);
}

export function toLoopProgressText(
  step: LoopedStep & Pick<Step, 'status'>,
  roundCount: number
): string {
  const finished = toFinishedLoopTotal(step, roundCount);
  const isStarted = finished > 0 && step.status !== 'done';
  return isStarted ? `${finished} of ${toLoopTotal(step, roundCount)}` : '';
}

export function toNextLoop({ loopCount, finishedRounds, finishedLoops }: LoopedStep) {
  return finishedLoops >= loopCount
    ? { round: finishedRounds + 1, loop: 0 }
    : { round: finishedRounds, loop: finishedLoops };
}

export function finishLoop(step: Step, roundCount: number, timeSpentSeconds: number | null): Step {
  const { round, loop } = toNextLoop(step);
  const isRoundOver = loop + 1 >= step.loopCount;
  const finished = {
    finishedRounds: isRoundOver ? round + 1 : round,
    finishedLoops: isRoundOver ? 0 : loop + 1,
  };
  const loops = toLoopsLeft(step, roundCount) === 0 ? {} : finished;
  const after = { ...step, ...loops };
  const isDone = toLoopsLeft(after, roundCount) === 0;
  const status = isDone ? ('done' as const) : ('ready' as const);
  return withAddedTime({ ...after, status, elapsedSeconds: undefined }, timeSpentSeconds);
}

export function finishEveryLoop(step: Step, roundCount: number): Step {
  const loopsLeft = toLoopsLeft(step, roundCount);
  const secondsLeft = loopsLeft === 0 ? null : loopsLeft * step.estimateSeconds;
  const finishedRounds = Math.max(roundCount, step.finishedRounds);
  const loops = { finishedRounds, finishedLoops: 0 };
  const finished = { ...step, status: 'done' as const, elapsedSeconds: undefined, ...loops };
  return withAddedTime(finished, secondsLeft);
}

export function toGroupRound(
  steps: (LoopedStep & Pick<Step, 'status'>)[],
  roundCount: number
): number {
  const openSteps = steps.filter(step => step.status !== 'done');

  if (steps.length === 0) {
    return 0;
  }

  const rounds = openSteps.map(step => toNextLoop(step).round);
  return Math.min(...rounds, roundCount - 1);
}

function withAddedTime(step: Step, addedSeconds: number | null): Step {
  const { timeSpentSeconds } = step;

  if (addedSeconds === null) {
    return step;
  }

  const total = (timeSpentSeconds ?? 0) + addedSeconds;
  return { ...step, timeSpentSeconds: Math.min(total, maxTimeSpentSeconds) };
}
