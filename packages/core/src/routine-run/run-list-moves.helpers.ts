import type { BackgroundTask } from './background-task.domain';
import type { RoutineRunClock } from './routine-run.domain';
import type { DeviceRuns } from '../running-device/running-device.domain';
import { isFurtherAlong, toMovedRun } from '../running-device/running-device.helpers';
import { toRunPhase } from './routine-run-state.helpers';
import type { ListedRun, RunActorStart, RunListContext } from './run-list.domain';
import { isGoing, toWaitingRuns } from './run-list-state.helpers';
import type { SavedRun } from './saved-run.domain';
import { toPauseOrder, toRunsInPauseOrder } from './saved-run.helpers';

export function toRestoredRuns(
  savedRuns: SavedRun[],
  { deviceTimeZone }: Pick<RunListContext, 'deviceTimeZone'>,
  startActor: RunActorStart
): ListedRun[] {
  return toRunsInPauseOrder(savedRuns).map(savedRun => {
    const { runId, source } = savedRun;
    const input = { deviceTimeZone, runId, source, savedRun };
    const actor = startActor(input);
    return { actor, snapshot: actor.getSnapshot() };
  });
}

export function toRunsJoinedHere(
  context: Pick<RunListContext, 'deviceTimeZone' | 'elsewhere' | 'runs'>,
  clock: RoutineRunClock,
  startActor: RunActorStart
): ListedRun[] {
  const now = clock.now();
  const movedAt = now.getTime();
  const runs = context.elsewhere?.runs ?? [];
  const moved = runs.map(run => toMovedRun(run, movedAt));
  const joined = toRestoredRuns(moved, context, startActor);
  return withJoinedRuns(context.runs, joined);
}

export function toTasksJoinedHere({
  background,
  elsewhere,
}: Pick<RunListContext, 'background' | 'elsewhere'>): BackgroundTask[] {
  const hereIds = background.map(({ id }) => id);
  const moved = elsewhere?.background ?? [];
  return [...background, ...moved.filter(({ id }) => !hereIds.includes(id))];
}

export function toRunsLeftHere(listed: ListedRun[], { runs, elsewhere }: DeviceRuns): ListedRun[] {
  const isMovedAway =
    elsewhere !== null && listed.some(run => isGoing(run) || isStartingBlock(run));

  if (isMovedAway) {
    return listed.filter(run => toRunPhase(run.snapshot) === 'loading' && !isStartingBlock(run));
  }

  return listed.filter(({ snapshot }) => {
    const { context } = snapshot;
    const isOutdated = runs.some(
      run => run.runId === context.runId && isFurtherAlong(run, context)
    );
    const phase = toRunPhase(snapshot);
    const isStandingStill = ['paused', 'waiting', 'held'].includes(phase);
    return !isStandingStill || !isOutdated;
  });
}

export function withJoinedRuns(listed: ListedRun[], joined: ListedRun[]): ListedRun[] {
  const waiting = toWaitingRuns(listed);
  const others = listed.filter(run => !waiting.includes(run));
  const inPauseOrder = [...joined, ...waiting].sort(
    (one, other) => toPauseOrder(one.snapshot.context) - toPauseOrder(other.snapshot.context)
  );
  return [...inPauseOrder, ...others];
}

export function hasRunsElsewhere({ elsewhere }: Pick<DeviceRuns, 'elsewhere'>): boolean {
  return elsewhere !== null && elsewhere.runs.length > 0;
}

export function toUnlistedRuns(listed: ListedRun[], { runs }: DeviceRuns): SavedRun[] {
  const listedIds = listed.map(run => run.snapshot.context.runId);
  return runs.filter(run => !listedIds.includes(run.runId));
}

function isStartingBlock({ snapshot }: ListedRun): boolean {
  return snapshot.context.source.type === 'block' && toRunPhase(snapshot) === 'loading';
}
