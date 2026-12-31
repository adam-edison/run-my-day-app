import type {
  RoutineRunPhase,
  RoutineRunSnapshot,
  RoutineRunState,
  RunEnding,
} from './routine-run.domain';
import { toCurrentCountsFrom } from './run-extension.helpers';
import { toCurrentEndsAt } from './run-time.helpers';
import { listTooLongRunSteps } from './run-too-long.helpers';

export function toRunState(snapshot: RoutineRunSnapshot): Omit<RoutineRunState, 'background'> {
  const { runId, source, name, timeZone, steps, currentIndex, notes } = snapshot.context;
  const { pausedAt, pauseSeconds, skippedIndexes, currentStartedAt } = snapshot.context;
  const { announcesStart, announcesEnd, completedInnerRuns } = snapshot.context;
  const { awayTaskIds, stoppedTaskIds } = snapshot.context;
  const currentEndsAt = toCurrentEndsAt(snapshot.context);
  const isPausedInOvertime = pausedAt !== null && pausedAt >= currentEndsAt;
  return {
    phase: toRunPhase(snapshot),
    runId,
    source,
    name,
    announcesStart,
    announcesEnd,
    steps,
    currentIndex,
    skippedIndexes,
    tooLongSteps: listTooLongRunSteps(snapshot.context),
    currentStartedAt,
    currentCountsFrom: toCurrentCountsFrom(snapshot.context),
    currentEndsAt,
    pausedAt,
    pauseSeconds,
    isOvertime: isPausedInOvertime || snapshot.matches({ active: { run: 'overtime' } }),
    timeZone,
    notes,
    openTaskIds: [...awayTaskIds, ...stoppedTaskIds],
    completedInnerRuns,
  };
}

export function toRunPhase(snapshot: RoutineRunSnapshot): RoutineRunPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value === 'opening' ? 'loading' : snapshot.value;
  }

  const { run } = snapshot.value.active;

  if (typeof run === 'object') {
    return 'paused';
  }

  return run === 'advancing' || run === 'overtime' ? 'running' : run;
}

export function toRunEnding({
  phase,
  source,
  skippedIndexes,
}: Pick<RoutineRunState, 'phase' | 'source' | 'skippedIndexes'>): RunEnding {
  if (phase === 'stopped') {
    return 'stopped';
  }

  const hasOpenStep = source.type !== 'routine' && skippedIndexes.length > 0;
  return hasOpenStep ? 'ended' : 'complete';
}
