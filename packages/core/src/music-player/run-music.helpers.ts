import type { RoutineRunPhase } from '../routine-run/routine-run.domain';
import type { MusicPlayerEvent, RunMoment } from './music-player.domain';

const overPhases: RoutineRunPhase[] = ['idle', 'complete', 'stopped'];

export function toRunMusicEvents(before: RunMoment, after: RunMoment): MusicPlayerEvent[] {
  if (overPhases.includes(after.phase)) {
    return before.phase === after.phase ? [] : [{ type: 'runEnded' }];
  }

  if (before.routineId !== after.routineId) {
    return [];
  }

  if (before.phase === 'running' && after.phase === 'paused') {
    return [{ type: 'runPaused' }];
  }

  return before.phase === 'paused' && after.phase === 'running' ? [{ type: 'runResumed' }] : [];
}
