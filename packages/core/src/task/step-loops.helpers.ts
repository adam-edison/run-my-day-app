import type { NestedGroup } from './step-group.domain';
import type {
  LoopedStep,
  MovedStep,
  NextLoop,
  RoundCounts,
  StepProgress,
} from './step-loops.domain';
import { maxTimeSpentSeconds } from './step-limits.domain';
import { toGroupPath } from './step-tree.helpers';
import type { Step } from './task.domain';

export const freshLoops = { finishedOuterRounds: undefined, finishedRounds: 0, finishedLoops: 0 };

export const freshProgress: StepProgress = {
  ...freshLoops,
  status: 'ready',
  timeSpentSeconds: null,
  elapsedSeconds: undefined,
};

export function toStepProgress(step: StepProgress): StepProgress {
  const { status, timeSpentSeconds, elapsedSeconds } = step;
  const { finishedOuterRounds, finishedRounds, finishedLoops } = step;
  const elapsed = elapsedSeconds === undefined ? {} : { elapsedSeconds };
  const loops = { finishedOuterRounds, finishedRounds, finishedLoops };
  return { status, timeSpentSeconds, ...elapsed, ...loops };
}

export function toMovedProgress({
  saved,
  progress,
  isSameGroup,
  isSameOuterGroup,
}: MovedStep): StepProgress {
  if (saved.status === 'done' || (isSameGroup && isSameOuterGroup)) {
    return toStepProgress(saved);
  }

  const timeSpentSeconds = isSameGroup ? saved.timeSpentSeconds : progress.timeSpentSeconds;
  const { status, elapsedSeconds } = saved;
  return { ...toStepProgress(progress), status, timeSpentSeconds, elapsedSeconds };
}

export function hasProgress(step: StepProgress): boolean {
  return (
    step.status !== freshProgress.status ||
    step.timeSpentSeconds !== null ||
    (step.finishedOuterRounds ?? 0) > 0 ||
    step.finishedRounds > 0 ||
    step.finishedLoops > 0
  );
}

export function toRoundCounts(
  groupId: string | null | undefined,
  groups: (NestedGroup & { loopCount: number })[]
): RoundCounts {
  const loopCounts = toGroupPath(groupId, groups).map(group => group.loopCount);
  const [roundCount = 1, outerRoundCount] = loopCounts.reverse();
  return { roundCount, outerRoundCount };
}

export function toLoopTotal(step: Pick<LoopedStep, 'loopCount'>, counts: RoundCounts): number {
  return step.loopCount * counts.roundCount * (counts.outerRoundCount ?? 1);
}

export function toLoopsLeft(step: LoopedStep, counts: RoundCounts): number {
  const { roundCount, outerRoundCount = 1 } = counts;
  const { outerRound, round, loop } = toNextLoop(step, roundCount);
  const roundsLeft = (outerRoundCount - outerRound) * roundCount - round;
  return Math.max(0, roundsLeft * step.loopCount - loop);
}

export function toFinishedLoopTotal(step: LoopedStep, counts: RoundCounts): number {
  return toLoopTotal(step, counts) - toLoopsLeft(step, counts);
}

export function toLoopProgressText(
  step: LoopedStep & Pick<Step, 'status'>,
  counts: RoundCounts
): string {
  const finished = toFinishedLoopTotal(step, counts);
  const isStarted = finished > 0 && step.status !== 'done';
  return isStarted ? `${finished} of ${toLoopTotal(step, counts)}` : '';
}

export function toNextLoop(step: LoopedStep, roundCount: number): NextLoop {
  const { round, loop } = toNextLoopOfGroup(step);
  const outerRound = step.finishedOuterRounds ?? 0;
  return round >= roundCount
    ? { outerRound: outerRound + 1, round: 0, loop: 0 }
    : { outerRound, round, loop };
}

export function toNextLoopOfGroup({ loopCount, finishedRounds, finishedLoops }: LoopedStep) {
  return finishedLoops >= loopCount
    ? { round: finishedRounds + 1, loop: 0 }
    : { round: finishedRounds, loop: finishedLoops };
}

export function finishLoop(step: Step, counts: RoundCounts, timeSpentSeconds: number | null): Step {
  const isNothingLeft = toLoopsLeft(step, counts) === 0;
  const after = isNothingLeft ? step : { ...step, ...toLoopsAfterNext(step, counts) };
  const isDone = toLoopsLeft(after, counts) === 0;
  const status = isDone ? ('done' as const) : ('ready' as const);
  return withAddedTime({ ...after, status, elapsedSeconds: undefined }, timeSpentSeconds);
}

export function finishEveryLoop(step: Step, counts: RoundCounts): Step {
  const { roundCount, outerRoundCount = 1 } = counts;
  const loopsLeft = toLoopsLeft(step, counts);
  const secondsLeft = loopsLeft === 0 ? null : loopsLeft * step.estimateSeconds;
  const outerRounds = Math.max(outerRoundCount - 1, step.finishedOuterRounds ?? 0);
  const finished = {
    ...step,
    status: 'done' as const,
    elapsedSeconds: undefined,
    ...toOuterProgress(outerRounds),
    finishedRounds: Math.max(roundCount, step.finishedRounds),
    finishedLoops: 0,
  };
  return withAddedTime(finished, secondsLeft);
}

export function toOuterProgress(outerRound: number): Pick<StepProgress, 'finishedOuterRounds'> {
  return { finishedOuterRounds: outerRound === 0 ? undefined : outerRound };
}

function toLoopsAfterNext(step: LoopedStep, { roundCount, outerRoundCount = 1 }: RoundCounts) {
  const { outerRound, round, loop } = toNextLoop(step, roundCount);
  const isRoundOver = loop + 1 >= step.loopCount;
  const roundAfter = isRoundOver ? round + 1 : round;
  const isOuterRoundOver = roundAfter >= roundCount && outerRound + 1 < outerRoundCount;
  return {
    ...toOuterProgress(isOuterRoundOver ? outerRound + 1 : outerRound),
    finishedRounds: isOuterRoundOver ? 0 : roundAfter,
    finishedLoops: isRoundOver ? 0 : loop + 1,
  };
}

function withAddedTime(step: Step, addedSeconds: number | null): Step {
  const { timeSpentSeconds } = step;

  if (addedSeconds === null) {
    return step;
  }

  const total = (timeSpentSeconds ?? 0) + addedSeconds;
  return { ...step, timeSpentSeconds: Math.min(total, maxTimeSpentSeconds) };
}
