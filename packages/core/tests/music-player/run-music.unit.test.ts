import { describe, expect, it } from 'vitest';

import { toRunMusicEvents, toSleepMusicEvents } from '../../src/music-player/music-player';

describe('what the runs tell the music', () => {
  it('names the run that is paused, resumed, or over', () => {
    const running = [{ runId: 'morning', phase: 'running' as const }];
    const paused = [{ runId: 'morning', phase: 'paused' as const }];

    expect(toRunMusicEvents(running, paused)).toEqual([{ type: 'runPaused', runId: 'morning' }]);
    expect(toRunMusicEvents(paused, running)).toEqual([{ type: 'runResumed', runId: 'morning' }]);
    expect(toRunMusicEvents(paused, [])).toEqual([{ type: 'runEnded', runId: 'morning' }]);
    expect(toRunMusicEvents(paused, paused)).toEqual([]);
  });

  it('changes nothing when a run starts, also when it pauses the run before it', () => {
    const morning = { runId: 'morning', phase: 'running' as const };
    const pausedMorning = { runId: 'morning', phase: 'paused' as const };
    const evening = { runId: 'evening', phase: 'running' as const };

    expect(toRunMusicEvents([], [morning])).toEqual([]);
    expect(toRunMusicEvents([morning], [pausedMorning, evening])).toEqual([]);
  });

  it('changes nothing when the app opens again with a paused run', () => {
    expect(toRunMusicEvents([], [{ runId: 'morning', phase: 'paused' as const }])).toEqual([]);
  });

  it('pauses the music when Stretch is paused while Housework only waits for Wash', () => {
    const housework = { runId: 'housework', phase: 'waiting' as const };
    const stretch = { runId: 'stretch', phase: 'running' as const };
    const pausedStretch = { runId: 'stretch', phase: 'paused' as const };

    expect(toRunMusicEvents([housework, stretch], [housework, pausedStretch])).toEqual([
      { type: 'runPaused', runId: 'stretch' },
    ]);
  });

  it('says that the evening run is over when it stops and the paused morning run shows again', () => {
    const morning = { runId: 'morning', phase: 'paused' as const };
    const evening = { runId: 'evening', phase: 'paused' as const };

    expect(toRunMusicEvents([morning, evening], [morning])).toEqual([
      { type: 'runEnded', runId: 'evening' },
    ]);
  });
});

describe('what Sleep tells the music', () => {
  it('pauses the music when Sleep starts, and does not resume it when Sleep ends', () => {
    expect(toSleepMusicEvents('off', 'on')).toEqual([{ type: 'pauseRequested' }]);
    expect(toSleepMusicEvents('on', 'on')).toEqual([]);
    expect(toSleepMusicEvents('on', 'off')).toEqual([]);
  });

  it('changes nothing when the app opens during Sleep', () => {
    expect(toSleepMusicEvents('unknown', 'on')).toEqual([]);
  });
});
