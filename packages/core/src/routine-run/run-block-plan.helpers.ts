import { listStepsAhead, toNextStep } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import { withInnerRunIds } from './inner-run.helpers';
import type { RoutineRunContext } from './routine-run.domain';
import { listCurrentBlockSteps } from './run-block.helpers';

export function toPlannedContents(
  context: RoutineRunContext,
  ids: RunIdsInterface,
  now: number
): Partial<RoutineRunContext> {
  const { block, blockLists, steps, currentIndex, isStepStarted } = context;

  if (block === null || blockLists === null) {
    return {};
  }

  const { plan, progress } = block;
  const moment = toBlockMoment(plan, { ...blockLists, now: new Date(now).toISOString() });
  const isOwnStepStarted = isStepStarted && listCurrentBlockSteps(context).length > 0;
  const opened = isOwnStepStarted ? block.opened : toNextStep({ plan, progress }, moment).progress;
  const ahead = listStepsAhead({ plan, progress: opened }, moment);
  const startedCount = currentIndex + (isStepStarted ? 1 : 0);
  const returned = steps.slice(startedCount).filter(step => step.returned !== undefined);
  const planned = [
    ...steps.slice(0, startedCount),
    ...returned,
    ...ahead.slice(isOwnStepStarted ? 1 : 0),
  ];
  return { block: { ...block, opened }, steps: withInnerRunIds(planned, ids, steps) };
}
