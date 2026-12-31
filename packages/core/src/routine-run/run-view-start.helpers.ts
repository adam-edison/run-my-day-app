import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toRoutinePlan } from '../block-run/block-plan.helpers';
import { listFirstSaves } from '../block-run/block-saves.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import { toPlayableLists } from './block-start.helpers';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunContent } from './run-source.domain';

export function toViewContents(
  content: RunContent,
  { deviceTimeZone, busyTaskIds }: Pick<RoutineRunContext, 'deviceTimeZone' | 'busyTaskIds'>,
  now: string
): Partial<RoutineRunContext> {
  if (content.type !== 'routine' || content.lists === undefined) {
    return {};
  }

  const plan = toRoutinePlan(content.routine);
  const progress = firstBlockProgress;
  const blockLists = toPlayableLists(content.lists, { deviceTimeZone, busyTaskIds });
  const moment = toBlockMoment(plan, { ...blockLists, now });
  const times = { eventId: null, endsAt: null, bufferMinutes: 0, isRestart: false };
  return {
    steps: [],
    saves: listFirstSaves({ plan, progress }, moment),
    block: { ...times, plan, progress, opened: progress },
    blockLists,
  };
}
