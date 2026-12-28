import type { GoingRun } from '../routine-run/run-list.domain';
import type { MusicPlayerEvent } from './music-player.domain';

export function toRunMusicEvents(before: GoingRun[], after: GoingRun[]): MusicPlayerEvent[] {
  const isAnyRunning = after.some(run => !run.isPaused);
  return before.flatMap(({ runId, isPaused }): MusicPlayerEvent[] => {
    const now = after.find(run => run.runId === runId);

    if (now === undefined) {
      return [{ type: 'runEnded', runId }];
    }

    if (isPaused && !now.isPaused) {
      return [{ type: 'runResumed', runId }];
    }

    const isPausedNow = !isPaused && now.isPaused;
    return isPausedNow && !isAnyRunning ? [{ type: 'runPaused', runId }] : [];
  });
}
