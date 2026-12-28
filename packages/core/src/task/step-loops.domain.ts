import type { Step } from './task.domain';

export type LoopedStep = Pick<Step, 'loopCount' | 'finishedRounds' | 'finishedLoops'>;

export type StepProgress = Pick<
  Step,
  'status' | 'timeSpentSeconds' | 'elapsedSeconds' | 'finishedRounds' | 'finishedLoops'
>;
