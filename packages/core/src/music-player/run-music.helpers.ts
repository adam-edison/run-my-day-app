import type { MusicPlayerEvent, MusicRun } from './music-player.domain';

export function toRunMusicEvents(before: MusicRun[], after: MusicRun[]): MusicPlayerEvent[] {
  const isAnyRunning = after.some(run => run.phase === 'running');
  return before.flatMap(({ runId, phase }): MusicPlayerEvent[] => {
    const now = after.find(run => run.runId === runId);

    if (now === undefined) {
      return [{ type: 'runEnded', runId }];
    }

    if (phase === 'paused' && now.phase !== 'paused') {
      return [{ type: 'runResumed', runId }];
    }

    const isPausedNow = phase !== 'paused' && now.phase === 'paused';
    return isPausedNow && !isAnyRunning ? [{ type: 'runPaused', runId }] : [];
  });
}
