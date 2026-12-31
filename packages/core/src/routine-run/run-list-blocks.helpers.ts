import { toPlayableLists } from './block-start.helpers';
import type { FollowedCalendar } from './calendar-following.domain';
import { toFollowedCalendar } from './calendar-following.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import type { CalendarOutlook } from './run-block.domain';
import type {
  BlocksElsewhere,
  ItemsToRead,
  ListedRun,
  RunListContext,
  RunListPieceInput,
} from './run-list.domain';
import { listBusyTaskIds } from './run-list-background.helpers';
import { isGoing } from './run-list-state.helpers';

export function toItemsToRead({ context, event }: RunListPieceInput): ItemsToRead {
  const { blockLists, itemsToRead } = context;
  const changedTaskId = event.type === 'itemsChanged' ? event.changedTaskId : undefined;

  if (changedTaskId === undefined || blockLists === null || itemsToRead === 'all') {
    return 'all';
  }

  return [...itemsToRead.filter(id => id !== changedTaskId), changedTaskId];
}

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

export function toBlocksElsewhere(
  context: RunListContext,
  now: number,
  ids: RunIdsInterface
): BlocksElsewhere {
  const { blockLists: lists, deviceTimeZone, elsewhere, openedAt } = context;

  if (lists === null || elsewhere === null) {
    return { waiting: [], endedRunIds: [] };
  }

  const moment = { lists, deviceTimeZone, busyTaskIds: listBusyTaskIds(context), openedAt, now };
  const goingRunIds = elsewhere.runs.map(({ runId }) => runId);
  const known = { memory: elsewhere.eventMemory, goingRunIds };
  const { startedRuns, endings } = toFollowedCalendar(moment, known, ids);
  return {
    waiting: startedRuns.flatMap(({ name, block }) =>
      block?.eventId ? [{ runId: block.eventId, name, isPaused: false }] : []
    ),
    endedRunIds: endings.map(({ runId }) => runId),
  };
}

export function isBlockDue({ startedRuns, messages, sleep }: FollowedCalendar): boolean {
  return startedRuns.length > 0 || messages.length > 0 || sleep.starts.length > 0;
}

export function listRunIdsToPause(
  { runs, runIdsToPause }: Pick<RunListContext, 'runs' | 'runIdsToPause'>,
  { sleep: { pausesRunsBefore } }: FollowedCalendar
): string[] {
  if (pausesRunsBefore === null) {
    return runIdsToPause;
  }

  const going = runs.filter(isGoing).map(({ actor }) => actor.getSnapshot().context);
  const earlier = going.filter(run => Date.parse(run.runStartedAt) < pausesRunsBefore);
  return earlier.map(({ runId }) => runId);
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
  return runs.filter(isGoing).map(({ actor, snapshot }) => {
    const kept = eventMemory.blocks.find(({ runId }) => runId === actor.id);
    const isLost = kept === undefined && snapshot.context.source.type === 'block';
    return { actor, nextBlock, endsAt: kept?.endsAt ?? null, lists: isLost ? null : lists };
  });
}
