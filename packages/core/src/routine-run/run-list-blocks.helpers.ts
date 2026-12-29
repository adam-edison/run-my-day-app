import { toPlayableLists } from './block-start.helpers';
import type { CalendarOutlook } from './run-block.domain';
import type { ListedRun, RunListContext } from './run-list.domain';
import { listBusyTaskIds } from './run-list-background.helpers';
import { isGoing } from './run-list-state.helpers';

export function toCalendarOutlooks(
  context: RunListContext
): (CalendarOutlook & Pick<ListedRun, 'actor'>)[] {
  const { blockLists, deviceTimeZone, eventMemory, runs, nextBlock } = context;

  if (blockLists === null) {
    return [];
  }

  const busyTaskIds = listBusyTaskIds(context);
  const lists = toPlayableLists(blockLists, { deviceTimeZone, busyTaskIds });
  return runs.filter(isGoing).map(({ actor }) => {
    const kept = eventMemory.blocks.find(({ runId }) => runId === actor.id);
    return kept === undefined
      ? { actor, nextBlock, endsAt: null, lists: null }
      : { actor, nextBlock, endsAt: kept.endsAt, lists };
  });
}
