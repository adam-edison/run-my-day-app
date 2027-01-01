import { sleepBlock } from '../block/block.domain';
import { firstBlockProgress } from '../block-run/block-progress.helpers';
import type { BlockEvent, BlockSchedule, ScheduleChange } from '../block-run/block-schedule.domain';
import { isDuringSleep, isSleepEvent, toAfterSleep } from '../block-run/sleep.helpers';
import type { BackgroundTask } from './background-task.domain';
import { toReadyTasks } from './background-task.helpers';
import { toRunStart } from './block-start.helpers';
import type { EventMemory, KeptBlock } from './event-memory.domain';
import { isSameEvent } from './event-memory.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import type { FollowedSleep, SleepNow } from './sleep-following.domain';

const emptyPlay = { plan: { isRepeating: false, entries: [] }, progress: firstBlockProgress };

export function isAsleep({ eventsOnNow }: BlockSchedule): boolean {
  return eventsOnNow.some(isSleepEvent);
}

export function listGoingSleeps({ blocks }: EventMemory): KeptBlock[] {
  return blocks.filter(kept => isSleepEvent(kept) && kept.state === 'going');
}

export function toFollowedSleep(
  { eventsOnNow }: BlockSchedule,
  { memory, changes }: { memory: EventMemory; changes: ScheduleChange[] },
  { now, ids }: { now: number; ids: RunIdsInterface }
): FollowedSleep {
  const going = listGoingSleeps(memory);
  const starting = eventsOnNow
    .filter(event => isSleepEvent(event) && !going.some(kept => isSameEvent(kept, event)))
    .map(event => {
      const hasRun = memory.blocks.some(kept => isSameEvent(kept, event));
      const startedAt = toRunStart({ event, hasRun }, now);
      return { event, hasRun, startedAt, kept: toKeptSleep(event, ids) };
    });
  const endings = changes.flatMap(change =>
    change.type === 'ended' && going.some(({ runId }) => runId === change.runId) ? [change] : []
  );
  const isGoingOn = going.some(({ runId }) => {
    const ending = endings.find(end => end.runId === runId);
    return starting.some(({ event }) => event.startsAt <= (ending?.endedAt ?? now));
  });
  return {
    started: starting.map(({ kept }) => kept),
    endedRunIds: endings.map(({ runId }) => runId),
    starts: starting.map(({ hasRun, startedAt, kept }) => ({
      ...toSleepRun(kept.runId),
      startedAt: new Date(startedAt).toISOString(),
      isRestart: hasRun,
    })),
    ends: endings.map(({ runId, endedAt }) => ({
      ...toSleepRun(runId),
      endedAt: new Date(endedAt).toISOString(),
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    })),
    isNewlyOn: starting.length > 0 && !isGoingOn,
  };
}

export function toSleepNow(
  { sleeps: times }: Pick<BlockSchedule, 'sleeps'>,
  before: SleepNow,
  { openedAt, now }: { openedAt: number; now: number }
): SleepNow {
  const isOn = isDuringSleep(now, times);
  const isJustOver = before.phase === 'on' && !isOn;
  const knownEnd = isJustOver ? Math.min(now, before.endsAt) : before.endsAt;
  const over = isJustOver ? [{ startsAt: before.onSince, endsAt: knownEnd }] : [];
  return {
    times,
    phase: isOn ? 'on' : 'off',
    onSince: toOnSince(before, { openedAt, now }),
    endsAt: isOn ? toAfterSleep(now, times) : knownEnd,
    over: [...before.over, ...over],
  };
}

export function toOnSince(
  { phase, onSince }: SleepNow,
  { openedAt, now }: { openedAt: number; now: number }
): number {
  const newlyOn = phase === 'unknown' ? openedAt : now;
  return phase === 'on' ? onSince : newlyOn;
}

export function listHeldTaskIds(
  background: BackgroundTask[],
  { times }: SleepNow,
  now: number
): string[] {
  return isDuringSleep(now, times) ? toReadyTasks(background).map(({ id }) => id) : [];
}

function toKeptSleep({ eventId, blockId, blockName, endsAt }: BlockEvent, ids: RunIdsInterface) {
  const runId = ids.createId();
  const state = 'going' as const;
  return { eventId, blockId, blockName, endsAt, runId, state, hasRun: true, play: emptyPlay };
}

function toSleepRun(runId: string) {
  return { runId, blockId: sleepBlock.id, blockName: sleepBlock.name };
}
