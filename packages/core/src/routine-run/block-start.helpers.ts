import { toBlockAnnouncements } from '../block/block-announcements.helpers';
import { toOverbookedMinutes } from '../block-run/block-room.helpers';
import { listFirstSaves } from '../block-run/block-saves.helpers';
import { listStepsAhead, toEndedProgress, toNextStep } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import { listRoutineMembers } from '../block-run/block-plan.helpers';
import { toDayAndTimeHistory, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import { toSkippedTaskMap } from '../skipped-task/skipped-task.helpers';
import type { BlockStart, CalendarMoment, StartedBlock } from './calendar-following.domain';
import type { RunIdsInterface } from './inner-run.domain';
import { withInnerRunIds } from './inner-run.helpers';
import type { SavedRun } from './saved-run.domain';
import type { PlayableLists } from './run-block.domain';
import type { BlockMessage } from './run-list.domain';

const LATEST_START_MILLISECONDS = 60_000;

export function toPlayableLists(
  { routines, labels, dayAndTimeHistory, tasks, skippedTasks }: BlockScreenLists,
  { deviceTimeZone, busyTaskIds }: Pick<CalendarMoment, 'deviceTimeZone' | 'busyTaskIds'>
): PlayableLists {
  return {
    tasks: tasks.filter(({ id }) => !busyTaskIds.includes(id)),
    members: listRoutineMembers(routines),
    skippedTasks: toSkippedTaskMap(skippedTasks),
    labels,
    history: toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone),
  };
}

export function hasStepsToPlay(start: BlockStart, moment: CalendarMoment): boolean {
  return !toBlockOpening(start, moment).isEmpty;
}

export function toStartedBlock(
  start: BlockStart,
  moment: CalendarMoment,
  ids: RunIdsInterface
): StartedBlock {
  const { event, play, hasRun } = start;
  const { plan } = play;
  const { now, history, blockMoment, next, saves, isEmpty } = toBlockOpening(start, moment);
  const runId = ids.createId();

  if (isEmpty) {
    const progress = toEndedProgress({ plan, progress: next.progress }, blockMoment);
    return { start, runId, startedRuns: [], play: { plan, progress } };
  }

  const startedAt = toRunStart(start, moment.now);
  const heardAt = event.startsAt < moment.openedAt ? moment.now : startedAt;
  const steps = listStepsAhead({ plan, progress: next.progress }, blockMoment);
  const block = moment.lists.blocks.find(({ id }) => id === event.blockId);
  const bufferMinutes = block?.bufferMinutes ?? 0;
  const overbookedMinutes = hasRun ? 0 : toOverbookedMinutes(steps, { ...event, bufferMinutes });
  const run: SavedRun = {
    runId,
    source: { type: 'block', id: event.blockId },
    name: event.blockName,
    announcesStart: false,
    announcesEnd: false,
    timeZone: toTimeZoneAt(history, now),
    steps: withInnerRunIds(steps, ids),
    currentIndex: 0,
    currentStartedAt: startedAt,
    isStepStarted: false,
    block: {
      eventId: event.eventId,
      endsAt: event.endsAt,
      bufferMinutes,
      isRestart: hasRun,
      announcements: {
        startedAt: heardAt,
        endSetAt: heardAt,
        overbookedMinutes,
        ...toBlockAnnouncements(block ?? {}),
      },
      plan,
      progress: play.progress,
      opened: next.progress,
    },
    pausedAt: null,
    pausedMilliseconds: 0,
    runStartedAt: new Date(startedAt).toISOString(),
    stepRuns: [],
    saves,
    savedAt: moment.now,
  };
  return { start, runId, startedRuns: [run], play };
}

export function listOverbookedMessages({ runId, startedRuns }: StartedBlock): BlockMessage[] {
  return startedRuns.flatMap(({ name, block }): BlockMessage[] => {
    const overMinutes = block?.announcements?.overbookedMinutes ?? 0;
    return overMinutes === 0 ? [] : [{ type: 'overbooked', runId, name, overMinutes }];
  });
}

export function toRunStart(
  { event, hasRun }: Pick<BlockStart, 'event' | 'hasRun'>,
  now: number
): number {
  const isOnTime = !hasRun && now - event.startsAt < LATEST_START_MILLISECONDS;
  return isOnTime ? event.startsAt : now;
}

function toBlockOpening({ play }: BlockStart, moment: CalendarMoment) {
  const now = new Date(moment.now).toISOString();
  const lists = toPlayableLists(moment.lists, moment);
  const blockMoment = toBlockMoment(play.plan, { ...lists, now });
  const next = toNextStep(play, blockMoment);
  const saves = listFirstSaves(play, blockMoment);
  const isEmpty = next.type === 'over' && saves.length === 0;
  return { now, history: lists.history, blockMoment, next, saves, isEmpty };
}
