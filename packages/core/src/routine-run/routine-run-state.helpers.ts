import type { RoutineRunPhase, RoutineRunSnapshot, RoutineRunState } from './routine-run.domain';
import { toCurrentEndsAt } from './run-time.helpers';

export function toRoutineRunState(snapshot: RoutineRunSnapshot): RoutineRunState {
  const { routineName, steps, currentIndex, notes } = snapshot.context;
  return {
    phase: toPhase(snapshot),
    routineName,
    steps,
    currentIndex,
    currentEndsAt: toCurrentEndsAt(snapshot.context),
    isRetryingSave: snapshot.matches({ active: { saving: 'retrying' } }),
    notes,
  };
}

function toPhase(snapshot: RoutineRunSnapshot): RoutineRunPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value;
  }

  return snapshot.matches({ active: { run: 'complete' } }) ? 'complete' : 'running';
}
