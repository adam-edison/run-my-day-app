import type { StartedRunPhase } from '../routine-run.domain';
import { useRunningRoutine } from './use-routine-run.hook';

export function useStartedRoutine() {
  const { state, isGoing, resume } = useRunningRoutine(false);
  const goingPhase: StartedRunPhase = state.phase === 'paused' ? 'paused' : 'running';

  return {
    toRunPhase: (routineId: string): StartedRunPhase =>
      isGoing && state.routineId === routineId ? goingPhase : 'none',
    resumeRun: resume,
  };
}
