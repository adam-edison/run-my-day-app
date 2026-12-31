import type { Step } from './task.domain';

export type LoopedStep = Pick<
  Step,
  'loopCount' | 'finishedOuterRounds' | 'finishedRounds' | 'finishedLoops'
>;

export type StepProgress = Pick<
  Step,
  | 'status'
  | 'timeSpentSeconds'
  | 'elapsedSeconds'
  | 'finishedOuterRounds'
  | 'finishedRounds'
  | 'finishedLoops'
>;

export interface RoundCounts {
  roundCount: number;
  outerRoundCount?: number | undefined;
}

export interface NextLoop {
  outerRound: number;
  round: number;
  loop: number;
}

export interface MovedStep {
  saved: StepProgress;
  progress: StepProgress;
  isSameGroup: boolean;
  isSameOuterGroup: boolean;
}
