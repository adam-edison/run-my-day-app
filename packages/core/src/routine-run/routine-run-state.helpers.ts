import type { RoutineRunPhase, RoutineRunSnapshot, RoutineRunState } from './routine-run.domain';
import { toCurrentCountsFrom } from './run-extension.helpers';
import { toCurrentEndsAt } from './run-time.helpers';

export function toRunState(snapshot: RoutineRunSnapshot): RoutineRunState {
  const { routineId, routineName, timeZone, steps, currentIndex, notes } = snapshot.context;
  const { pausedAt, pauseSeconds, skippedIndexes, currentStartedAt } = snapshot.context;
  const { announcesStart, announcesEnd } = snapshot.context;
  const currentEndsAt = toCurrentEndsAt(snapshot.context);
  const isPausedInOvertime = pausedAt !== null && pausedAt >= currentEndsAt;
  return {
    phase: toRunPhase(snapshot),
    routineId,
    routineName,
    announcesStart,
    announcesEnd,
    steps,
    currentIndex,
    skippedIndexes,
    currentStartedAt,
    currentCountsFrom: toCurrentCountsFrom(snapshot.context),
    currentEndsAt,
    pausedAt,
    pauseSeconds,
    isOvertime: isPausedInOvertime || snapshot.matches({ active: { run: 'overtime' } }),
    timeZone,
    notes,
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
