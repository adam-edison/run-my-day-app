import { describe, expect, it } from 'vitest';

import { toRunMusicEvents } from '../../src/music-player/music-player';

describe('what the runs tell the music', () => {
  it('names the run that is paused, resumed, or over', () => {
    const running = [{ runId: 'morning', isPaused: false }];
    const paused = [{ runId: 'morning', isPaused: true }];

    expect(toRunMusicEvents(running, paused)).toEqual([{ type: 'runPaused', runId: 'morning' }]);
    expect(toRunMusicEvents(paused, running)).toEqual([{ type: 'runResumed', runId: 'morning' }]);
    expect(toRunMusicEvents(paused, [])).toEqual([{ type: 'runEnded', runId: 'morning' }]);
    expect(toRunMusicEvents(paused, paused)).toEqual([]);
  });

  it('changes nothing when a run starts, also when it pauses the run before it', () => {
    const morning = { runId: 'morning', isPaused: false };
    const pausedMorning = { runId: 'morning', isPaused: true };
    const evening = { runId: 'evening', isPaused: false };

    expect(toRunMusicEvents([], [morning])).toEqual([]);
    expect(toRunMusicEvents([morning], [pausedMorning, evening])).toEqual([]);
  });

  it('changes nothing when the app opens again with a paused run', () => {
    expect(toRunMusicEvents([], [{ runId: 'morning', isPaused: true }])).toEqual([]);
  });

  it('says that the evening run is over when it stops and the paused morning run shows again', () => {
    const morning = { runId: 'morning', isPaused: true };
    const evening = { runId: 'evening', isPaused: true };

    expect(toRunMusicEvents([morning, evening], [morning])).toEqual([
      { type: 'runEnded', runId: 'evening' },
    ]);
  });
});
