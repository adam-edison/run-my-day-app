import type { Block } from '../block/block.domain';
import { findBlocksOfTitle } from '../block/block-name.helpers';
import type { BlockLists, BlockMoment, BlockPlay } from '../block-run/block-plan.domain';
import { toBlockPlan, toRoutineTaskIds } from '../block-run/block-plan.helpers';
import { firstBlockProgress } from '../block-run/block-progress.helpers';
import { toOverbookedMinutes, toWorkSeconds } from '../block-run/block-room.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import type { TimelineEvent, TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isReached, toTimelineMoment } from '../day-timeline/timeline-moment.helpers';
import type { Routine } from '../routine/routine.domain';
import { isTaskRunnable } from '../routine-run/run-task.helpers';
import type { Task } from '../task/task.domain';
import type {
  EventAhead,
  EventPlan,
  EventPlanner,
  PlannedEvent,
  PlanViewMoment,
  PlanViewSource,
} from './plan-view.domain';
import { toPlannedRows, toPlannedSeconds, toPlannedWork } from './planned-work.helpers';
import { toTasksAfterWork } from './tasks-after-work.helpers';

const millisecondsPerMinute = 60_000;

const millisecondsPerSecond = 1000;

const secondsPerMinute = 60;

export function toPlanViewSource(input: PlanViewMoment): PlanViewSource {
  const timeline = toPlanTimeline(input);
  return { input, timeline, planUntil: toEventPlanner(input, timeline) };
}

export function toPlanTimeline(input: PlanViewMoment): TimelineMoment {
  const minute = Math.floor(Date.parse(input.now) / millisecondsPerMinute) * millisecondsPerMinute;
  const now = new Date(minute).toISOString();
  return toTimelineMoment({ ...input, now, isRunGoing: false, dayRead: null });
}

export function toEventPlanner(input: PlanViewMoment, timeline: TimelineMoment): EventPlanner {
  const ahead = listEventsAhead(input, timeline);
  const planned: PlannedEvent[] = [];
  let tasks = input.tasks.filter(isTaskRunnable);

  return lastDay => {
    const wanted = ahead.filter(({ event }) => event.firstDate <= lastDay);
    const unplanned = wanted.slice(planned.length);

    for (const eventAhead of unplanned) {
      const { plannedEvent, tasksAfter } = planEvent(eventAhead, tasks, { input, timeline });
      planned.push(plannedEvent);
      tasks = tasksAfter;
    }

    return planned.slice(0, wanted.length);
  };
}

function planEvent(
  { event, block }: EventAhead,
  tasks: Task[],
  { input, timeline }: Pick<PlanViewSource, 'input' | 'timeline'>
): EventPlan {
  const { routines, labels } = input;
  const { history, now } = timeline;
  const { bufferMinutes } = block;
  const endsAt = event.endsAt.epochMilliseconds;
  const startsAt = Math.max(event.startsAt.epochMilliseconds, now.epochMilliseconds);
  const bufferSeconds = bufferMinutes * secondsPerMinute;
  const roomSeconds = Math.max(0, toSeconds(endsAt - startsAt) - bufferSeconds);
  const lengthSeconds = toSeconds(endsAt - event.startsAt.epochMilliseconds) - bufferSeconds;
  const play = toEventPlay(event, block, input);
  const moment = toEventMoment(play, {
    tasks,
    routineTaskIds: toRoutineTaskIds(routines),
    labels,
    history,
    now: new Date(startsAt).toISOString(),
  });
  const { steps, passSteps } = toPlannedWork(play, moment, roomSeconds);
  const length = { startsAt, endsAt, bufferMinutes };
  const plannedEvent = {
    event,
    block,
    lengthSeconds: Math.max(0, lengthSeconds),
    plannedSeconds: toPlannedSeconds(steps),
    workSeconds: toWorkSeconds(passSteps),
    overMinutes: play.progress.isLaterPass ? 0 : toOverbookedMinutes(passSteps, length),
    rows: toPlannedRows(steps),
  };
  return { plannedEvent, tasksAfter: toTasksAfterWork(tasks, steps, { history, startsAt }) };
}

function listEventsAhead(
  { blocks }: PlanViewMoment,
  { events, now }: TimelineMoment
): EventAhead[] {
  const ahead = events.filter(({ endsAt }) => !isReached(endsAt, now));
  return ahead.flatMap(event => {
    const [block] = findBlocksOfTitle(blocks, event.title);
    return block === undefined ? [] : [{ event, block }];
  });
}

function toEventMoment({ plan }: BlockPlay, lists: BlockLists): BlockMoment {
  const routines = plan.entries.flatMap(entry => ('routine' in entry ? [entry.routine] : []));
  const routineTaskIds = routines.flatMap(listTaskIds);
  const taskIds = new Set(routineTaskIds);
  const tasks = lists.tasks.filter(({ id }) => taskIds.has(id));
  return { ...toBlockMoment(plan, lists), tasks };
}

function listTaskIds({ entries }: Routine): string[] {
  return entries.flatMap(entry => ('task' in entry ? [entry.task.id] : listTaskIds(entry.routine)));
}

function toEventPlay(
  event: TimelineEvent,
  block: Block,
  { blocksOnNow, routines, taskViews }: PlanViewMoment
): BlockPlay {
  const onNow = blocksOnNow.find(
    ({ eventId, blockId }) => eventId === event.id && blockId === block.id
  );
  const plan = onNow?.plan ?? toBlockPlan(block, { routines, taskViews });
  return { plan, progress: onNow?.progress ?? firstBlockProgress };
}

function toSeconds(milliseconds: number): number {
  return milliseconds / millisecondsPerSecond;
}
