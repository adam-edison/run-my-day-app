import { Temporal } from 'temporal-polyfill';

import type { Block } from '../block/block.domain';
import { findBlocksOfTitle } from '../block/block-name.helpers';
import { listRoutineMembers, toBlockPlan } from '../block-run/block-plan.helpers';
import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toWorkSeconds } from '../block-run/block-room.helpers';
import { listStepsAhead } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import { toShortDayName } from '../day-and-time/user-date.helpers';
import type { TimelineEvent, TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isReached, toLengthText, toStartText } from '../day-timeline/timeline-moment.helpers';
import type { PlannedEvent, PlanViewMoment } from '../plan-view/plan-view.domain';
import { toWorkText } from '../plan-view/plan-view-page.helpers';
import { toPlanTimeline, toPlanViewSource } from '../plan-view/planned-events.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import { toSkippedTaskMap } from '../skipped-task/skipped-task.helpers';
import type { BlockOutlook, PlannedBlock } from './block-screen.domain';

const DAYS_WITH_NAMES = 6;
const SECONDS_PER_MINUTE = 60;

export function toBlockOutlook(
  block: PlannedBlock & Pick<Block, 'id'>,
  input: PlanViewMoment
): BlockOutlook {
  const blocks = input.blocks.map(saved =>
    saved.id === block.id ? { ...saved, ...block } : saved
  );
  const outlook = toBlockOutlooks({ ...input, blocks }, [block.id]).get(block.id);
  return outlook ?? toOutlookWithoutEvent(block, input);
}

export function toBlockOutlooks(
  input: PlanViewMoment,
  blockIds: string[]
): Map<string, BlockOutlook> {
  const { timeline, planUntil } = toPlanViewSource(input);
  const { lastReadAt, daysAhead } = input.calendarRead;
  const daysRead = lastReadAt === null ? null : daysAhead;
  const blocks = input.blocks.filter(({ id }) => blockIds.includes(id));
  const nextEvents = blocks.flatMap(block => listNextEvents(block, input, timeline));
  const lastDay = nextEvents.reduce(
    (latest, { firstDate }) => (firstDate > latest ? firstDate : latest),
    ''
  );
  const planned = planUntil(lastDay);
  const outlooks = blocks.map(block => {
    const next = planned.find(one => one.block.id === block.id);
    const outlook =
      next === undefined
        ? toOutlookWithoutEvent(block, input)
        : toEventOutlook(next, timeline, daysRead);
    return [block.id, outlook] as const;
  });
  return new Map(outlooks);
}

export function toOverText(overMinutes: number): string {
  return `over by ${formatEstimate(overMinutes * SECONDS_PER_MINUTE)}`;
}

function listNextEvents(
  block: Block,
  { blocks }: PlanViewMoment,
  { events, now }: TimelineMoment
): TimelineEvent[] {
  const next = events.find(
    ({ title, endsAt }) =>
      findBlocksOfTitle(blocks, title)[0]?.id === block.id && !isReached(endsAt, now)
  );
  return next === undefined ? [] : [next];
}

function toEventOutlook(
  { event, workSeconds, overMinutes }: PlannedEvent,
  timeline: TimelineMoment,
  daysRead: number | null
): BlockOutlook {
  return {
    nextText: toNextText(event, timeline),
    daysRead,
    workText: toWorkText(workSeconds),
    lengthText: toLengthText(event.startsAt, event.endsAt),
    overMinutes,
  };
}

function toOutlookWithoutEvent(block: PlannedBlock, input: PlanViewMoment): BlockOutlook {
  const { routines, taskViews, tasks, skippedTasks, labels, calendarRead } = input;
  const { lastReadAt, daysAhead } = calendarRead;
  const { history, now } = toPlanTimeline(input);
  const plan = toBlockPlan(block, { routines, taskViews });
  const moment = toBlockMoment(plan, {
    tasks,
    members: listRoutineMembers(routines),
    skippedTasks: toSkippedTaskMap(skippedTasks),
    labels,
    history,
    now: now.toString(),
  });
  const steps = listStepsAhead({ plan, progress: firstBlockProgress }, moment);
  const workSeconds = toWorkSeconds(steps);
  return {
    nextText: null,
    daysRead: lastReadAt === null ? null : daysAhead,
    workText: toWorkText(workSeconds),
    lengthText: null,
    overMinutes: 0,
  };
}

function toNextText(
  { startsAt, endsAt, firstDate }: TimelineEvent,
  { now, today, timeZone }: TimelineMoment
): string {
  if (isReached(startsAt, now)) {
    return `until ${toStartText(endsAt, timeZone)}`;
  }

  const time = toStartText(startsAt, timeZone);
  const day = Temporal.PlainDate.from(today).until(firstDate).days;

  if (day === 0) {
    return `today ${time}`;
  }

  const dayText =
    day <= DAYS_WITH_NAMES ? toShortDayName(firstDate) : toMonthDayText(firstDate, today);
  return `${dayText} ${time}`;
}
