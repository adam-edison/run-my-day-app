import { describe, expect, it } from 'vitest';

import { toRunMusicEvents } from '../../src/music-player/music-player';

describe('what a run tells the music', () => {
  it('pauses and resumes the music with the same run', () => {
    const running = { routineId: 'morning', phase: 'running' } as const;
    const paused = { routineId: 'morning', phase: 'paused' } as const;

    expect(toRunMusicEvents(running, paused)).toEqual([{ type: 'runPaused' }]);
    expect(toRunMusicEvents(paused, running)).toEqual([{ type: 'runResumed' }]);
  });

  it('changes nothing when a run starts, or when another run takes the place of a paused one', () => {
    const none = { routineId: '', phase: 'idle' } as const;
    const pausedMorning = { routineId: 'morning', phase: 'paused' } as const;
    const runningEvening = { routineId: 'evening', phase: 'running' } as const;

    expect(toRunMusicEvents(none, runningEvening)).toEqual([]);
    expect(toRunMusicEvents(pausedMorning, runningEvening)).toEqual([]);
    expect(toRunMusicEvents(runningEvening, pausedMorning)).toEqual([]);
  });

  it('changes nothing when the app opens again with a paused run', () => {
    const loading = { routineId: '', phase: 'loading' } as const;
    const paused = { routineId: 'morning', phase: 'paused' } as const;

    expect(toRunMusicEvents(loading, paused)).toEqual([]);
  });

  it('ends the hold on the music when the run is stopped or complete', () => {
    const paused = { routineId: 'morning', phase: 'paused' } as const;
    const running = { routineId: 'morning', phase: 'running' } as const;
    const stopped = { routineId: 'morning', phase: 'stopped' } as const;
    const complete = { routineId: 'morning', phase: 'complete' } as const;

    expect(toRunMusicEvents(paused, stopped)).toEqual([{ type: 'runEnded' }]);
    expect(toRunMusicEvents(running, complete)).toEqual([{ type: 'runEnded' }]);
    expect(toRunMusicEvents(stopped, stopped)).toEqual([]);
  });
});
