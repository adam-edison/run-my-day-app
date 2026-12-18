import type { RoutineRunPhase, RoutineRunSnapshot, RoutineRunState } from './routine-run.domain';
import { toCurrentEndsAt } from './run-time.helpers';

export function toRoutineRunState(snapshot: RoutineRunSnapshot): RoutineRunState {
  const { routineName, timeZone, steps, currentIndex, notes, pausedLeft } = snapshot.context;
  const currentEndsAt =
    pausedLeft === null ? toCurrentEndsAt(snapshot.context) : Date.now() + pausedLeft;
  return {
    phase: toPhase(snapshot),
    routineName,
    steps,
    currentIndex,
    currentEndsAt,
    pausedLeft,
    isOvertime: snapshot.matches({ active: { run: 'overtime' } }),
    timeZone,
    notes,
  };
}

function toPhase(snapshot: RoutineRunSnapshot): RoutineRunPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value;
  }

  if (snapshot.matches({ active: { run: 'complete' } })) {
    return 'complete';
  }

  if (
    snapshot.matches({ active: { run: 'stopped' } }) ||
    snapshot.matches({ active: { run: 'stopping' } })
  ) {
    return 'stopped';
  }

  if (snapshot.matches({ active: { run: 'paused' } })) {
    return 'paused';
  }

  return 'running';
}
