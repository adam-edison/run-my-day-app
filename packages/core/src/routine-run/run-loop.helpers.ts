import type { RunLoop } from '../task/task-request.domain';
import type { RunStep } from './routine-run.domain';
import type { RunSource } from './run-source.domain';

export function toRunLoop(
  { stepId, completionCount, loopCount, group }: RunStep,
  source: RunSource,
  unfinishedStepIds: string[]
): RunLoop {
  const isLastRound = group === null || group.roundNumber === group.roundCount;
  return {
    completionCount,
    roundCount: group?.roundCount ?? 1,
    loopCount,
    isLastOfStep: isLastRound && !unfinishedStepIds.includes(stepId),
    isLastOfTask: source.type !== 'step' && unfinishedStepIds.length === 0,
  };
}
