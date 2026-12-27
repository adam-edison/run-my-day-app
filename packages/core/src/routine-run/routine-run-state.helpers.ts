import type { RoutineRunPhase, RoutineRunSnapshot, RoutineRunState } from './routine-run.domain';
import { toCurrentCountsFrom } from './run-extension.helpers';
import { toCurrentEndsAt } from './run-time.helpers';

export function toRoutineRunState(snapshot: RoutineRunSnapshot): RoutineRunState {
  const { routineId, routineName, timeZone, steps, currentIndex, notes } = snapshot.context;
  const { pausedAt, pauseSeconds, skippedIndexes } = snapshot.context;
  const currentEndsAt = toCurrentEndsAt(snapshot.context);
  const isPausedInOvertime = pausedAt !== null && pausedAt >= currentEndsAt;
  return {
    phase: toPhase(snapshot),
    routineId,
    routineName,
    steps,
    currentIndex,
    skippedIndexes,
    currentCountsFrom: toCurrentCountsFrom(snapshot.context),
    currentEndsAt,
    pausedAt,
    pauseSeconds,
    isOvertime: isPausedInOvertime || snapshot.matches({ active: { run: 'overtime' } }),
    timeZone,
    notes,
  };
}

function toPhase(snapshot: RoutineRunSnapshot): RoutineRunPhase {
  if (typeof snapshot.value === 'string') {
    const { value } = snapshot;
    return value === 'closed' || value === 'restoring' ? 'loading' : value;
  }

  const { run } = snapshot.value.active;

  if (typeof run === 'object') {
    return 'paused';
  }

  return run === 'advancing' || run === 'overtime' ? 'running' : run;
}
