import { describe, expect, it } from 'vitest';

import { toMusicMoment } from '../../src/run-music/run-music';
import { followDuringMusic, toLines, toOneStepRun } from '../_fixtures/announcement/one-step-run';

describe('the music of a routine in a block', () => {
  it('gets quieter while you hear that the block starts and ends', () => {
    const blockAnnouncements = {
      startedAt: 0,
      endSetAt: 0,
      overbookedMinutes: 0,
      announcesStart: true,
      announcesOverbooked: true,
      announcesWarning: false,
      warningSeconds: 300,
      announcesEnd: true,
    };
    const step = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const block = { blockEndsAt: 60_000, blockAnnouncements };
    const state = { ...step, ...block, announcesStart: false, announcesEnd: false };

    const queues = followDuringMusic(new Map(), [{ runId: 'cleaning', state }], 0);

    const music = { queues, musicChangesAt: Number.NEGATIVE_INFINITY };
    expect(toLines(queues)).toEqual(['100 Cleaning', '1600 Dishes', '60000 default sound']);
    expect(toMusicMoment(music, 0)).toEqual({ level: 'full', changesAt: 25 });
    expect(toMusicMoment(music, 25)).toEqual({ level: 'lowered', changesAt: 1100 });
    expect(toMusicMoment(music, 30_000)).toEqual({ level: 'full', changesAt: 59_925 });
    expect(toMusicMoment(music, 59_925)).toEqual({ level: 'lowered', changesAt: 60_500 });
  });
});
