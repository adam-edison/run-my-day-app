import { toPlayableLists } from './block-start.helpers';
import type { FollowedCalendar } from './calendar-following.domain';
import { toFollowedCalendar } from './calendar-following.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import type { CalendarOutlook } from './run-block.domain';
import type { ListedRun, RunListContext } from './run-list.domain';
import { listBusyTaskIds } from './run-list-background.helpers';
import { isGoing } from './run-list-state.helpers';

export function listFollowedCalendars(
  context: RunListContext,
  now: number,
  ids: RunIdsInterface
): FollowedCalendar[] {
  const {
    blockLists: lists,
    deviceTimeZone,
    elsewhere,
    eventMemory: memory,
    openedAt,
    runs,
  } = context;

  if (lists === null || elsewhere !== null) {
    return [];
  }

  const moment = { lists, deviceTimeZone, busyTaskIds: listBusyTaskIds(context), openedAt, now };
  const goingRunIds = runs.filter(isGoing).map(({ actor }) => actor.id);
  return [toFollowedCalendar(moment, { memory, goingRunIds }, ids)];
}

export function isBlockDue({ startedRuns, messages }: FollowedCalendar): boolean {
  return startedRuns.length > 0 || messages.length > 0;
}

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
