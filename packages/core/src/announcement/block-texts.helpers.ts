import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toBlockPlan } from '../block-run/block-plan.helpers';
import type { BlockEvent } from '../block-run/block-schedule.domain';
import { listStepsAhead } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import type { Block } from '../block/block.domain';
import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import { toPlayableLists } from '../routine-run/block-start.helpers';
import { toCalendarSchedule } from '../routine-run/calendar-following.helpers';
import type { PlayableLists } from '../routine-run/run-block.domain';
import type { RunListContext } from '../routine-run/run-list.domain';
import type { AnnouncedRun } from './announcement.domain';
import { toPlannedAnnouncements } from './run-announcements.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function listComingBlockTexts({
  blockLists: lists,
  deviceTimeZone,
  eventMemory,
  nextBlock,
}: Pick<
  RunListContext,
  'blockLists' | 'deviceTimeZone' | 'eventMemory' | 'nextBlock'
>): (() => string[])[] {
  if (lists === null || nextBlock === null) {
    return [];
  }

  const { startsAt: now } = nextBlock;
  const { events } = toCalendarSchedule({ lists, deviceTimeZone, now }, eventMemory.blocks);
  const playable = toPlayableLists(lists, { deviceTimeZone, busyTaskIds: [] });
  const coming = events.filter(({ startsAt }) => startsAt >= now);
  return coming.flatMap(event => {
    const own = lists.blocks.filter(({ id }) => id === event.blockId);
    return own.map(block => () => toBlockTexts(block, event, { lists, playable }));
  });
}

function toBlockTexts(
  block: Block,
  event: BlockEvent,
  { lists, playable }: { lists: BlockScreenLists; playable: PlayableLists }
): string[] {
  const { startsAt, endsAt } = event;
  const availableSeconds = (endsAt - startsAt) / MILLISECONDS_PER_SECOND;
  const plan = toBlockPlan(block, lists);
  const moment = toBlockMoment(plan, { ...playable, now: new Date(startsAt).toISOString() });
  const run: AnnouncedRun = {
    phase: 'running',
    runId: event.eventId,
    name: event.blockName,
    announcesStart: false,
    announcesEnd: false,
    steps: listStepsAhead({ plan, progress: firstBlockProgress }, moment, availableSeconds),
    currentIndex: 0,
    currentStartedAt: startsAt,
    currentEndsAt: startsAt,
    viewEndsAt: Number.POSITIVE_INFINITY,
    pausedAt: null,
    pauseSeconds: null,
    openTaskIds: [],
    completedInnerRuns: [],
    background: [],
    blockEndsAt: null,
    nextBlock: null,
  };
  return toPlannedAnnouncements(run).map(({ text }) => text);
}
