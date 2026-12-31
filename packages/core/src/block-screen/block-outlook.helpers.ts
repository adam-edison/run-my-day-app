import { Temporal } from 'temporal-polyfill';

import { findBlocksOfTitle } from '../block/block-name.helpers';
import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toBlockPlan, toRoutineTaskIds } from '../block-run/block-plan.helpers';
import { toOverbookedMinutes, toWorkSeconds } from '../block-run/block-room.helpers';
import { listStepsAhead } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import { toDayAndTimeHistory, toShortDayName } from '../day-and-time/user-date.helpers';
import type { TimelineEvent, TimelineMoment } from '../day-timeline/day-timeline.domain';
import {
  isReached,
  toLengthText,
  toStartText,
  toTimelineMoment,
} from '../day-timeline/timeline-moment.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import { toMonthDayText } from '../task/due-text.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type {
  BlockOutlook,
  BlockScreenMoment,
  EventTimes,
  PlannedBlock,
} from './block-screen.domain';

const DAYS_WITH_NAMES = 6;
const SECONDS_PER_MINUTE = 60;

export function toBlockOutlook(block: PlannedBlock, input: BlockScreenMoment): BlockOutlook {
  const timeline = toTimelineMoment({ ...input, isRunGoing: false, dayRead: null });
  const event = timeline.events.find(
    ({ title, endsAt }) =>
      findBlocksOfTitle([block], title).length > 0 && !isReached(endsAt, timeline.now)
  );

  const steps = listPlannedSteps(block, input, event?.startsAt ?? timeline.now);
  const workText = toWorkText(steps);
  const { lastReadAt, daysAhead } = input.calendarRead;
  const daysRead = lastReadAt === null ? null : daysAhead;

  if (event === undefined) {
    return { nextText: null, daysRead, workText, lengthText: null, overMinutes: 0 };
  }

  return {
    nextText: toNextText(event, timeline),
    daysRead,
    workText,
    lengthText: toLengthText(event.startsAt, event.endsAt),
    overMinutes: toOverMinutes(block, event, steps),
  };
}

export function toOverText(overMinutes: number): string {
  return `over by ${formatEstimate(overMinutes * SECONDS_PER_MINUTE)}`;
}

export function toEventOverMinutes(event: EventTimes, input: BlockScreenMoment): number {
  const [block] = findBlocksOfTitle(input.blocks, event.title);

  if (block === undefined) {
    return 0;
  }

  const steps = listPlannedSteps(block, input, event.startsAt);
  return toOverMinutes(block, event, steps);
}

function listPlannedSteps(
  block: PlannedBlock,
  input: BlockScreenMoment,
  startsAt: Temporal.Instant
): RunStep[] {
  const { routines, taskViews, tasks, labels, dayAndTimeHistory, deviceTimeZone } = input;
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const startText = startsAt.toString();
  const now = Date.parse(startText) > Date.parse(input.now) ? startText : input.now;
  const plan = toBlockPlan(block, { routines, taskViews });
  const lists = { tasks, routineTaskIds: toRoutineTaskIds(routines), labels, history, now };
  const moment = toBlockMoment(plan, lists);
  return listStepsAhead({ plan, progress: firstBlockProgress }, moment);
}

function toOverMinutes(
  { bufferMinutes }: PlannedBlock,
  { startsAt, endsAt }: EventTimes,
  steps: RunStep[]
): number {
  return toOverbookedMinutes(steps, {
    startsAt: startsAt.epochMilliseconds,
    endsAt: endsAt.epochMilliseconds,
    bufferMinutes,
  });
}

function toWorkText(steps: RunStep[]): string {
  const workSeconds = toWorkSeconds(steps);
  const workMinutes = Math.ceil(workSeconds / SECONDS_PER_MINUTE);
  return formatEstimate(workMinutes * SECONDS_PER_MINUTE);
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
