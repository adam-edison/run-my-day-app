import type { RunLoop } from '../task/task-request.domain';
import type { RunStep } from './routine-run.domain';
import type { RunSource } from './run-source.domain';

export function toRunLoop(
  { stepId, completionCount, loopCount, groups }: RunStep,
  source: RunSource,
  unfinishedStepIds: string[]
): RunLoop {
  const isLastRound = groups.every(group => group.roundNumber === group.roundCount);
  const [roundCount = 1, outerRoundCount] = groups.map(group => group.roundCount).reverse();
  return {
    completionCount,
    ...(outerRoundCount === undefined ? {} : { outerRoundCount }),
    roundCount,
    loopCount,
    isLastOfStep: isLastRound && !unfinishedStepIds.includes(stepId),
    isLastOfTask: source.type !== 'step' && unfinishedStepIds.length === 0,
  };
}
