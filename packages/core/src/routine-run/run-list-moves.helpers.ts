import type { RoutineRunClock } from './routine-run.domain';
import type { DeviceRuns } from '../running-device/running-device.domain';
import { toMovedRun } from '../running-device/running-device.helpers';
import { toRunPhase } from './routine-run-state.helpers';
import type { ListedRun, RunActorStart, RunListContext } from './run-list.domain';
import { isGoing } from './run-list-state.helpers';
import type { SavedRun } from './saved-run.domain';

export function toRunsInPauseOrder(runs: SavedRun[]): SavedRun[] {
  return [...runs].sort((one, other) => toPauseOrder(one) - toPauseOrder(other));
}

export function toRestoredRuns(
  savedRuns: SavedRun[],
  { deviceTimeZone }: Pick<RunListContext, 'deviceTimeZone'>,
  startActor: RunActorStart
): ListedRun[] {
  return toRunsInPauseOrder(savedRuns).map(savedRun => {
    const { runId, routineId } = savedRun;
    const input = { deviceTimeZone, runId, routineId, savedRun };
    const actor = startActor(input);
    return { actor, snapshot: actor.getSnapshot() };
  });
}

export function toRunsMovedHere(
  context: Pick<RunListContext, 'deviceTimeZone' | 'elsewhere'>,
  clock: RoutineRunClock,
  startActor: RunActorStart
): ListedRun[] {
  const now = clock.now();
  const movedAt = now.getTime();
  const runs = context.elsewhere?.runs ?? [];
  const moved = runs.map(run => toMovedRun(run, movedAt));
  return toRestoredRuns(moved, context, startActor);
}

export function toRunsLeftHere(listed: ListedRun[], { elsewhere }: DeviceRuns): ListedRun[] {
  const isMovedAway = elsewhere !== null && listed.some(isGoing);
  return isMovedAway ? listed.filter(run => toRunPhase(run.snapshot) === 'loading') : listed;
}

export function hasRunsElsewhere({ elsewhere }: Pick<DeviceRuns, 'elsewhere'>): boolean {
  return elsewhere !== null && elsewhere.runs.length > 0;
}

export function toUnlistedRuns(
  { runs: listed }: Pick<RunListContext, 'runs'>,
  { runs }: DeviceRuns
): SavedRun[] {
  const listedIds = listed.map(run => run.snapshot.context.runId);
  return runs.filter(run => !listedIds.includes(run.runId));
}

function toPauseOrder({ pausedAt }: SavedRun): number {
  return pausedAt ?? Number.MAX_SAFE_INTEGER;
}
