import { describe, expect, it } from 'vitest';

import { toMusicMoment } from '../../src/run-music/run-music';
import { toQueues } from '../_fixtures/announcement/played-queues';

describe('how loud the music is at a moment of a run', () => {
  it('is lowered from 75 milliseconds before the app speaks until it is done', () => {
    const queues = toQueues([{ sound: 'speech', startsAt: 1000, endsAt: 1600 }]);
    const input = { queues, musicChangesAt: Number.POSITIVE_INFINITY };

    expect(toMusicMoment(input, 0)).toEqual({ levelPercent: 100, voice: null, changesAt: 925 });
    expect(toMusicMoment(input, 925)).toMatchObject({ levelPercent: 40, changesAt: 1600 });
    expect(toMusicMoment(input, 1600)).toEqual({ levelPercent: 100, voice: null, changesAt: null });
  });

  it('is silent from 75 milliseconds before other music starts', () => {
    const queues = toQueues([{ sound: 'speech', startsAt: 1000, endsAt: 1600 }]);
    const input = { queues, musicChangesAt: 1000 };

    expect(toMusicMoment(input, 0)).toEqual({ levelPercent: 100, voice: null, changesAt: 925 });
    expect(toMusicMoment(input, 925)).toMatchObject({ levelPercent: 0, changesAt: 1600 });
    expect(toMusicMoment(input, 1600)).toEqual({ levelPercent: 0, voice: null, changesAt: 2000 });
  });

  it('comes back when the expected change does not come within a second', () => {
    const input = { queues: toQueues([null]), musicChangesAt: 1000 };

    expect(toMusicMoment(input, 1999)).toMatchObject({ levelPercent: 0, changesAt: 2000 });
    expect(toMusicMoment(input, 2000)).toMatchObject({ levelPercent: 100, changesAt: null });
  });
});
